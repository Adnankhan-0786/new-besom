"""SQL for the Demand and Load pages: the same queries as the old Datvis project (demand_service.py,
DEMAND_ANALYSIS_QUERY = query 5 and LOAD_UTILISATION_QUERY = query 6), unchanged except for the bind names.

KR_CONSUMER_MTR_MASTER  one row per consumer meter (CIRCLE, DIVISION, SUBDIVISION, CCB_MULTIPLIER, CONTRACT_DEMAND ...)
CISADM.MDM_LP           load profile per meter per day; P7_3_18_0_0 is the reading summed / maxed per day

Both take one date. DAYPROFILE_DATE can be stored with the year as 0026 or as 2026, so the date is
bound twice (:date_short and :date_full), as Datvis did. An empty circle / division / subdivision means all.
"""

# Both queries give the same rows as the Datvis originals (checked on test data with awkward cases); only the
# order of work changes, so they stay quick on a big CISADM.MDM_LP:
#  - the date is filtered INSIDE the MDM_LP part, so only that day's readings are read and grouped
#    (Datvis grouped every meter for every day first and dropped the other days afterwards);
#  - INNER JOIN in place of LEFT JOIN + a WHERE on the MDM_LP date (which already dropped unmatched meters);
#  - only the columns the result needs (no consumer names or addresses are read).

# Query 5: per subdivision, how many meters had a highest demand (x multiplier) above their contract demand.
DEMAND_DAILY = """
    SELECT /*+ PARALLEL*/ MST.CIRCLE, MST.DIVISION, MST.SUBDIVISION, LP.DAYPROFILE_DATE,
        SUM(CASE WHEN (MST.CCB_MULTIPLIER * LP.MAX_DMD) > MST.CONTRACT_DEMAND THEN 1 ELSE 0 END) CNT
    FROM KR_CONSUMER_MTR_MASTER MST
    INNER JOIN (
        SELECT /*+ PARALLEL*/ METERNO, DAYPROFILE_DATE, MAX(P7_3_18_0_0) MAX_DMD
        FROM CISADM.MDM_LP
        WHERE DAYPROFILE_DATE IN (:date_short, :date_full)
        GROUP BY DISCOM, AGENCY, METERNO, BADGE_NBR, DAYPROFILE_DATE
    ) LP ON MST.METER_SERIALNO = LP.METERNO
    WHERE MST.CIRCLE = NVL(:circle, MST.CIRCLE)
      AND MST.DIVISION = NVL(:division, MST.DIVISION)
      AND MST.SUBDIVISION = NVL(:subdivision, MST.SUBDIVISION)
    GROUP BY MST.CIRCLE, MST.DIVISION, MST.SUBDIVISION, LP.DAYPROFILE_DATE
    HAVING SUM(CASE WHEN (MST.CCB_MULTIPLIER * LP.MAX_DMD) > MST.CONTRACT_DEMAND THEN 1 ELSE 0 END) != 0
"""

# Query 6: per subdivision, how many consumers (accounts) and their total consumption (x multiplier).
LOAD_DAILY = """
    SELECT /*+ PARALLEL*/ MST.CIRCLE, MST.DIVISION, MST.SUBDIVISION, LP.DAYPROFILE_DATE,
        COUNT(MST.ACCOUNT_ID) CNT,
        SUM(MST.CCB_MULTIPLIER * LP.TOT_CONS) TOT_CONS
    FROM KR_CONSUMER_MTR_MASTER MST
    INNER JOIN (
        SELECT /*+ PARALLEL*/ METERNO, DAYPROFILE_DATE, SUM(P7_3_18_0_0) TOT_CONS
        FROM CISADM.MDM_LP
        WHERE DAYPROFILE_DATE IN (:date_short, :date_full)
        GROUP BY DISCOM, AGENCY, METERNO, BADGE_NBR, DAYPROFILE_DATE
    ) LP ON MST.METER_SERIALNO = LP.METERNO
    WHERE MST.CIRCLE = NVL(:circle, MST.CIRCLE)
      AND MST.DIVISION = NVL(:division, MST.DIVISION)
      AND MST.SUBDIVISION = NVL(:subdivision, MST.SUBDIVISION)
    GROUP BY MST.CIRCLE, MST.DIVISION, MST.SUBDIVISION, LP.DAYPROFILE_DATE
    HAVING SUM(MST.CCB_MULTIPLIER * LP.TOT_CONS) > 0 AND COUNT(MST.ACCOUNT_ID) != 0
"""

# The Circle / Division / Subdivision lists for the filters, from the same table the queries filter on,
# so every name in a list matches the queries.
HIERARCHY = """
    SELECT DISTINCT CIRCLE, DIVISION, SUBDIVISION
    FROM KR_CONSUMER_MTR_MASTER
    WHERE CIRCLE IS NOT NULL AND DIVISION IS NOT NULL AND SUBDIVISION IS NOT NULL
    ORDER BY CIRCLE, DIVISION, SUBDIVISION
"""

# Demand trend for the drawing at the top of the Demand page: query 5 for a run of days in one go, added up per
# day over all circles (the same as summing query 5's CNT over every subdivision, day by day). The NOT NULL
# checks keep the same meters query 5 keeps when no area is chosen (NVL(:circle, MST.CIRCLE) drops NULL areas).
# The day range is bound twice, for dates stored with the year as 0026 and as 2026.
DEMAND_TREND = """
    SELECT /*+ PARALLEL*/ LP.DAYPROFILE_DATE,
        SUM(CASE WHEN (MST.CCB_MULTIPLIER * LP.MAX_DMD) > MST.CONTRACT_DEMAND THEN 1 ELSE 0 END) CNT
    FROM KR_CONSUMER_MTR_MASTER MST
    INNER JOIN (
        SELECT /*+ PARALLEL*/ METERNO, DAYPROFILE_DATE, MAX(P7_3_18_0_0) MAX_DMD
        FROM CISADM.MDM_LP
        WHERE DAYPROFILE_DATE BETWEEN :from_short AND :to_short
           OR DAYPROFILE_DATE BETWEEN :from_full AND :to_full
        GROUP BY DISCOM, AGENCY, METERNO, BADGE_NBR, DAYPROFILE_DATE
    ) LP ON MST.METER_SERIALNO = LP.METERNO
    WHERE MST.CIRCLE IS NOT NULL AND MST.DIVISION IS NOT NULL AND MST.SUBDIVISION IS NOT NULL
    GROUP BY LP.DAYPROFILE_DATE
"""
