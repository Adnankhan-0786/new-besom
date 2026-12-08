"""SQL for the Home page. Everything comes from the same two tables as the other pages:

KR_CONSUMER_MTR_MASTER  one row per consumer meter (CIRCLE, DIVISION, SUBDIVISION, ACCOUNT_ID, METER_SERIALNO ...)
CISADM.MDM_LP           load profile per meter per day (DAYPROFILE_DATE)

Only rows with a circle, division and subdivision are counted, the same rows the other pages can filter on.
"""

# Size of the network, one row per division: how many subdivisions, consumers (accounts) and meters it has.
# The page adds these up per circle and overall.
NETWORK_BY_DIVISION = """
    SELECT CIRCLE, DIVISION,
        COUNT(DISTINCT SUBDIVISION) SUBDIVISIONS,
        COUNT(DISTINCT ACCOUNT_ID) CONSUMERS,
        COUNT(DISTINCT METER_SERIALNO) METERS
    FROM KR_CONSUMER_MTR_MASTER
    WHERE CIRCLE IS NOT NULL AND DIVISION IS NOT NULL AND SUBDIVISION IS NOT NULL
    GROUP BY CIRCLE, DIVISION
    ORDER BY CIRCLE, DIVISION
"""

# The exact totals (an account or meter listed under two divisions is counted once here).
NETWORK_TOTALS = """
    SELECT COUNT(DISTINCT ACCOUNT_ID) CONSUMERS, COUNT(DISTINCT METER_SERIALNO) METERS
    FROM KR_CONSUMER_MTR_MASTER
    WHERE CIRCLE IS NOT NULL AND DIVISION IS NOT NULL AND SUBDIVISION IS NOT NULL
"""

# Meters that sent a load profile, per day, for a run of days: how many of the master table's meters have
# at least one MDM_LP row that day. DAYPROFILE_DATE can be stored with the year as 0026 or 2026, so the day
# is read as 2026 either way before counting, and each meter is counted once per day.
REPORTING_BY_DAY = """
    SELECT /*+ PARALLEL*/ DAY, COUNT(DISTINCT METERNO) METERS
    FROM (
        SELECT LP.METERNO,
            CASE WHEN EXTRACT(YEAR FROM LP.DAYPROFILE_DATE) < 100
                 THEN ADD_MONTHS(TRUNC(LP.DAYPROFILE_DATE), 24000)
                 ELSE TRUNC(LP.DAYPROFILE_DATE) END DAY
        FROM CISADM.MDM_LP LP
        WHERE (LP.DAYPROFILE_DATE BETWEEN :from_short AND :to_short
            OR LP.DAYPROFILE_DATE BETWEEN :from_full AND :to_full)
          AND EXISTS (
              SELECT 1 FROM KR_CONSUMER_MTR_MASTER MST
              WHERE MST.METER_SERIALNO = LP.METERNO
                AND MST.CIRCLE IS NOT NULL AND MST.DIVISION IS NOT NULL AND MST.SUBDIVISION IS NOT NULL
          )
    )
    GROUP BY DAY
"""

# Active members on one day: consumers (accounts) whose meter sent at least one load profile row that day.
# The day is bound twice, for dates stored with the year as 0026 and as 2026.
ACTIVE_CONSUMERS = """
    SELECT /*+ PARALLEL*/ COUNT(DISTINCT MST.ACCOUNT_ID) CONSUMERS
    FROM KR_CONSUMER_MTR_MASTER MST
    WHERE MST.CIRCLE IS NOT NULL AND MST.DIVISION IS NOT NULL AND MST.SUBDIVISION IS NOT NULL
      AND EXISTS (
          SELECT 1 FROM CISADM.MDM_LP LP
          WHERE LP.METERNO = MST.METER_SERIALNO
            AND LP.DAYPROFILE_DATE IN (:date_short, :date_full)
      )
"""
