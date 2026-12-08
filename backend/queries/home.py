"""SQL for the Home page. Everything comes from the same two tables as the other pages:

KR_CONSUMER_MTR_MASTER  one row per consumer meter (CIRCLE, ACCOUNT_ID, METER_SERIALNO ...)
CISADM.MDM_LP           load profile per meter per day (DAYPROFILE_DATE)

Hierarchy on the Home page: DISCOM > Zone > Circle > Section. Only rows with a circle are counted.
"""

# The master table's columns, to find which name it uses for DISCOM, zone, section and the install date.
MASTER_COLUMNS = """
    SELECT COLUMN_NAME, DATA_TYPE FROM ALL_TAB_COLUMNS WHERE TABLE_NAME = 'KR_CONSUMER_MTR_MASTER'
"""

# Names tried, in order, for each level of the hierarchy. The first one the table has is used.
# Only names from these lists ever go into the SQL below.
LEVEL_COLUMNS = {
    "discom": ["DISCOM", "DISCOM_NAME", "DISCOM_CODE", "COMPANY"],
    "zone": ["ZONE", "ZONE_NAME", "ZONE_CODE"],
    "section": ["SECTION", "SECTION_NAME", "SECTION_CODE", "SUBDIVISION"],
    # a DATE / TIMESTAMP column only
    "installed": ["INSTALL_DATE", "INSTALLATION_DATE", "METER_INSTALL_DATE", "MTR_INSTALL_DATE", "INSTALLED_DATE",
                  "DATE_OF_INSTALLATION", "INSTALLED_ON", "CREATED_DATE", "CREATION_DATE"],
}


def network_by_circle(discom: str | None, zone: str | None, section: str) -> str:
    """One row per circle (with its DISCOM and zone when the table has them): how many sections and consumers.
    The column names come from LEVEL_COLUMNS only."""
    d = f"MAX({discom})" if discom else "NULL"
    z = f"MAX({zone})" if zone else "NULL"
    return f"""
    SELECT {d} DISCOM, {z} ZONE, CIRCLE,
        COUNT(DISTINCT {section}) SECTIONS,
        COUNT(DISTINCT ACCOUNT_ID) CONSUMERS
    FROM KR_CONSUMER_MTR_MASTER
    WHERE CIRCLE IS NOT NULL
    GROUP BY CIRCLE
    """


def network_totals(discom: str | None, zone: str | None, section: str) -> str:
    """The exact totals over the whole table (a section or consumer listed twice is counted once)."""
    d = f"COUNT(DISTINCT {discom})" if discom else "NULL"
    z = f"COUNT(DISTINCT {zone})" if zone else "NULL"
    return f"""
    SELECT {d} DISCOMS, {z} ZONES, COUNT(DISTINCT CIRCLE) CIRCLES,
        COUNT(DISTINCT {section}) SECTIONS, COUNT(DISTINCT ACCOUNT_ID) CONSUMERS,
        COUNT(DISTINCT METER_SERIALNO) METERS
    FROM KR_CONSUMER_MTR_MASTER
    WHERE CIRCLE IS NOT NULL
    """


# When the master table has no DISCOM column: each circle's DISCOM as the load profile names it
# (MDM_LP.DISCOM) on one day. Bound twice for dates stored with the year as 0026 and as 2026.
CIRCLE_DISCOM = """
    SELECT /*+ PARALLEL*/ MST.CIRCLE, MAX(LP.DISCOM) DISCOM
    FROM KR_CONSUMER_MTR_MASTER MST
    INNER JOIN CISADM.MDM_LP LP ON LP.METERNO = MST.METER_SERIALNO
    WHERE LP.DAYPROFILE_DATE IN (:date_short, :date_full) AND MST.CIRCLE IS NOT NULL
    GROUP BY MST.CIRCLE
"""

def installed_by_month(col: str) -> str:
    """Meters installed in each month from :first_month on, by the install-date column (from LEVEL_COLUMNS only)."""
    return f"""
    SELECT TRUNC({col}, 'MM') MONTH, COUNT(DISTINCT METER_SERIALNO) METERS
    FROM KR_CONSUMER_MTR_MASTER
    WHERE CIRCLE IS NOT NULL AND {col} >= :first_month AND {col} < :after_month
    GROUP BY TRUNC({col}, 'MM')
    """


def installed_before(col: str) -> str:
    """Meters installed before :first_month: where the running total starts."""
    return f"""
    SELECT COUNT(DISTINCT METER_SERIALNO) METERS
    FROM KR_CONSUMER_MTR_MASTER
    WHERE CIRCLE IS NOT NULL AND {col} < :first_month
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
