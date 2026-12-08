"""SQL for the Consumer page: the same query as the old Datvis project (consumer_service.py,
BASE_EVENTS_QUERY), which its Consumer page used.

KR_CONSUMER_MTR_MASTER  one row per consumer meter
CISADM.MDM_EVENT        meter events. EVENTCODE '13' = power failure / restoration,
                        STATUS 0 = supply lost, STATUS 1 = supply restored

One row per consumer meter per day that has events. {filters} is built in
consumer_service.py from fixed pieces with bind parameters (:name) only.
FETCH FIRST (Oracle 12c and later, as Datvis used) stops the database at MAX_EVENT_ROWS, newest days first.
"""

CONSUMER_DAILY_EVENTS = """
    SELECT
        TMP.CIRCLE,
        TMP.DIVISION,
        TMP.SUBDIVISION,
        TMP.CONSUMER_NAME,
        TMP.RRNO,
        TMP.METER_SERIALNO,
        TMP.ACCOUNT_ID,
        TRUNC(EVT.EVENT_DATETIME) AS EVENT_DATE,
        SUM(CASE WHEN EVT.STATUS = 0 THEN 1 ELSE 0 END) AS FAILURE_CNT,
        SUM(CASE WHEN EVT.STATUS = 1 THEN 1 ELSE 0 END) AS RESTORE_CNT
    FROM KR_CONSUMER_MTR_MASTER TMP
    INNER JOIN CISADM.MDM_EVENT EVT
        ON TMP.METER_SERIALNO = EVT.METERNO
        AND EVT.EVENTCODE = '13'
    WHERE 1=1
    {filters}
    GROUP BY
        TMP.CIRCLE,
        TMP.DIVISION,
        TMP.SUBDIVISION,
        TMP.CONSUMER_NAME,
        TMP.RRNO,
        TMP.METER_SERIALNO,
        TMP.ACCOUNT_ID,
        TRUNC(EVT.EVENT_DATETIME)
    ORDER BY EVENT_DATE DESC
    FETCH FIRST :max_rows ROWS ONLY
"""

# Network figure for the drawing at the top of the Consumer page: power failures and restorations on one day,
# over every meter in KR_CONSUMER_MTR_MASTER (the meters the Consumer page can search). Same event rules as
# above (EVENTCODE '13', STATUS 0 = lost, 1 = restored). EXISTS counts each event once, even if a meter is
# listed on more than one row of the master table.
NETWORK_DAY_EVENTS = """
    SELECT
        SUM(CASE WHEN EVT.STATUS = 0 THEN 1 ELSE 0 END) AS FAILURE_CNT,
        SUM(CASE WHEN EVT.STATUS = 1 THEN 1 ELSE 0 END) AS RESTORE_CNT
    FROM CISADM.MDM_EVENT EVT
    WHERE EVT.EVENTCODE = '13'
      AND EVT.EVENT_DATETIME >= TO_DATE(:day, 'YYYY-MM-DD')
      AND EVT.EVENT_DATETIME < TO_DATE(:day, 'YYYY-MM-DD') + 1
      AND EXISTS (SELECT 1 FROM KR_CONSUMER_MTR_MASTER TMP WHERE TMP.METER_SERIALNO = EVT.METERNO)
"""
