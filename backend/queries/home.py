"""SQL for the Home page.

KR_CONSUMER_MTR_MASTER  one row per consumer meter (CIRCLE, ACCOUNT_ID, METER_SERIALNO ...)
CISADM.MDM_LP           load profile per meter per day (DAYPROFILE_DATE)

KR_ACT_ADMIN_HIR        the admin hierarchy: DISCOM > Zone > Circle > Section (fountain and the DISCOM / zone charts)
"""

# ---------- the hierarchy: the same queries as Datvis (backend/services/hierarchy_service.py) ----------
# KPI cards: DISCOM, zone and circle counted DISTINCT; every row of KR_ACT_ADMIN_HIR is a section (COUNT(*)).
ADMIN_STATS = """
    SELECT
        (SELECT COUNT(DISTINCT DISCOM) FROM KR_ACT_ADMIN_HIR) AS TOTAL_DISCOMS,
        (SELECT COUNT(DISTINCT ZONE) FROM KR_ACT_ADMIN_HIR) AS TOTAL_ZONES,
        (SELECT COUNT(DISTINCT CIRCLE) FROM KR_ACT_ADMIN_HIR) AS TOTAL_CIRCLES,
        (SELECT COUNT(*) FROM KR_ACT_ADMIN_HIR) AS TOTAL_SECTIONS
    FROM DUAL
"""

# Total consumers and meters (Datvis CONSUMER_STATS_QUERY; Datvis shows TOTAL_METERS as "active meters").
CONSUMER_STATS = """
    SELECT
        COUNT(DISTINCT ACCOUNT_ID) AS TOTAL_CONSUMERS,
        COUNT(DISTINCT METER_SERIALNO) AS TOTAL_METERS
    FROM KR_CONSUMER_MTR_MASTER
"""

# DISCOM-wise and zone-wise charts: per DISCOM and zone, its circles (DISTINCT) and sections (COUNT(*),
# as Datvis DISCOM_DIST_QUERY / ZONE_DIST_QUERY). Adding these up per DISCOM gives Datvis's DISCOM figures.
DISCOM_ZONE = """
    SELECT DISCOM, ZONE, COUNT(DISTINCT CIRCLE) AS CIRCLES, COUNT(*) AS SECTIONS
    FROM KR_ACT_ADMIN_HIR
    WHERE DISCOM IS NOT NULL
    GROUP BY DISCOM, ZONE
"""


# ---------- monthly growth: meters installed, from the installation date in the consumer master table ----------
# Datvis lists INSTALLATION_DATE for KR_CONSUMER_MTR_MASTER. The table's date columns are read first and the first
# of these names it has is used, so the query runs even if the column is named a little differently.
# Only names from this list ever go into the SQL.
INSTALL_DATE_NAMES = ["INSTALLATION_DATE", "INSTALL_DATE", "METER_INSTALL_DATE", "INSTALLED_DATE", "INST_DATE", "METER_INSTALLATION_DATE"]

MASTER_DATE_COLUMNS = """
    SELECT COLUMN_NAME FROM ALL_TAB_COLUMNS
    WHERE TABLE_NAME = 'KR_CONSUMER_MTR_MASTER' AND (DATA_TYPE = 'DATE' OR DATA_TYPE LIKE 'TIMESTAMP%')
"""

# Meters (each once) installed before :start, and in each month from :start on. {col} is a name from INSTALL_DATE_NAMES.
INSTALLED_BEFORE = """
    SELECT COUNT(DISTINCT METER_SERIALNO) AS METERS FROM KR_CONSUMER_MTR_MASTER WHERE {col} < :start_month
"""
INSTALLED_BY_MONTH = """
    SELECT TRUNC({col}, 'MM') AS MONTH, COUNT(DISTINCT METER_SERIALNO) AS METERS
    FROM KR_CONSUMER_MTR_MASTER
    WHERE {col} >= :start_month AND {col} < ADD_MONTHS(TRUNC(SYSDATE, 'MM'), 1)
    GROUP BY TRUNC({col}, 'MM')
"""


# Meters that sent at least one load profile row on any day of a run of days (each meter once).
METERS_SEEN = """
    SELECT /*+ PARALLEL*/ COUNT(DISTINCT LP.METERNO) METERS
    FROM CISADM.MDM_LP LP
    WHERE (LP.DAYPROFILE_DATE BETWEEN :from_short AND :to_short
        OR LP.DAYPROFILE_DATE BETWEEN :from_full AND :to_full)
      AND EXISTS (
          SELECT 1 FROM KR_CONSUMER_MTR_MASTER MST
          WHERE MST.METER_SERIALNO = LP.METERNO AND MST.CIRCLE IS NOT NULL
      )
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
                AND MST.CIRCLE IS NOT NULL
          )
    )
    GROUP BY DAY
"""

# Active members on one day: consumers (accounts) whose meter sent at least one load profile row that day.
# The day is bound twice, for dates stored with the year as 0026 and as 2026.
ACTIVE_CONSUMERS = """
    SELECT /*+ PARALLEL*/ COUNT(DISTINCT MST.ACCOUNT_ID) CONSUMERS
    FROM KR_CONSUMER_MTR_MASTER MST
    WHERE MST.CIRCLE IS NOT NULL
      AND EXISTS (
          SELECT 1 FROM CISADM.MDM_LP LP
          WHERE LP.METERNO = MST.METER_SERIALNO
            AND LP.DAYPROFILE_DATE IN (:date_short, :date_full)
      )
"""
