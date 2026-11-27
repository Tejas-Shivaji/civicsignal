from __future__ import annotations

from datetime import datetime, timedelta, timezone

from app.gemini_service import DEPARTMENTS
from app.schemas import Category, Language, ReviewStatus, Severity, TicketStatus

_BASE_TIME = datetime(2026, 11, 20, 9, 0, 0, tzinfo=timezone.utc)


def _ts(hours_offset: int) -> str:
    return (_BASE_TIME + timedelta(hours=hours_offset)).isoformat()


def get_seed_tickets() -> list[dict]:
    """Return 18 realistic Bengaluru sample tickets across 6 wards (is_sample=True)."""
    raw_items = [
        # Indiranagar (3)
        ("CS-2026-S00001", Category.POTHOLE, Severity.HIGH, "Indiranagar", 12.9784, 77.6408,
         "100 Feet Road near CMH Signal, Indiranagar", TicketStatus.RESOLVED, 2, 26,
         "Deep pothole on 100 Feet Road slowing peak-hour traffic.", Language.EN, 0.94),
        ("CS-2026-S00002", Category.GARBAGE, Severity.MEDIUM, "Indiranagar", 12.9756, 77.6382,
         "12th Main HAL 2nd Stage, Indiranagar", TicketStatus.UNDER_REVIEW, 14, None,
         "Overflowing garbage pile beside residential corner.", Language.KN, 0.88),
        ("CS-2026-S00003", Category.STREETLIGHT, Severity.MEDIUM, "Indiranagar", 12.9719, 77.6412,
         "80 Feet Road near Indiranagar Metro, Indiranagar", TicketStatus.SUBMITTED, 30, None,
         "Two consecutive streetlights dark along pedestrian stretch.", Language.EN, 0.82),

        # Koramangala (3)
        ("CS-2026-S00004", Category.DRAINAGE, Severity.HIGH, "Koramangala", 12.9352, 77.6245,
         "80 Feet Road, Koramangala 4th Block", TicketStatus.RESOLVED, 4, 40,
         "Blocked stormwater drain causing waterlogging near junction.", Language.EN, 0.91),
        ("CS-2026-S00005", Category.WATER_LEAK, Severity.HIGH, "Koramangala", 12.9341, 77.6198,
         "1st Cross, Koramangala 5th Block", TicketStatus.UNDER_REVIEW, 22, None,
         "Burst BWSSB distribution pipe leaking clean water onto road.", Language.HI, 0.93),
        ("CS-2026-S00006", Category.POTHOLE, Severity.LOW, "Koramangala", 12.9298, 77.6289,
         "Sarjapur Road Junction, Koramangala 3rd Block", TicketStatus.SUBMITTED, 50, None,
         "Uneven asphalt patch and shallow pothole near bus bay.", Language.EN, 0.79),

        # Bellandur (3)
        ("CS-2026-S00007", Category.DRAINAGE, Severity.HIGH, "Bellandur", 12.9260, 77.6762,
         "Outer Ring Road Service Lane, Bellandur", TicketStatus.RESOLVED, 6, 54,
         "Sewage overflow from manhole onto service lane.", Language.TA, 0.90),
        ("CS-2026-S00008", Category.GARBAGE, Severity.HIGH, "Bellandur", 12.9295, 77.6721,
         "Ecospace Rear Gate Road, Bellandur", TicketStatus.SUBMITTED, 60, None,
         "Unsegregated waste dumped along vacant plot boundary.", Language.EN, 0.87),
        ("CS-2026-S00009", Category.POTHOLE, Severity.MEDIUM, "Bellandur", 12.9242, 77.6801,
         "Green Glen Layout Main Road, Bellandur", TicketStatus.UNDER_REVIEW, 72, None,
         "Cluster of potholes near school crossing.", Language.KN, 0.85),

        # Whitefield (3)
        ("CS-2026-S00010", Category.WATER_LEAK, Severity.MEDIUM, "Whitefield", 12.9698, 77.7499,
         "ITPL Main Road near Hope Farm, Whitefield", TicketStatus.RESOLVED, 8, 36,
         "Continuous valve leakage flooding footpath.", Language.EN, 0.89),
        ("CS-2026-S00011", Category.STREETLIGHT, Severity.HIGH, "Whitefield", 12.9762, 77.7410,
         "Graphite India Road, Whitefield", TicketStatus.UNDER_REVIEW, 84, None,
         "Broken streetlight pole tilting toward traffic lane.", Language.HI, 0.92),
        ("CS-2026-S00012", Category.OTHER_CIVIC, Severity.MEDIUM, "Whitefield", 12.9645, 77.7528,
         "Varthur Kodi Circle, Whitefield", TicketStatus.SUBMITTED, 96, None,
         "Damaged pedestrian guardrail and broken curb slab.", Language.EN, 0.77),

        # Jayanagar (3)
        ("CS-2026-S00013", Category.GARBAGE, Severity.LOW, "Jayanagar", 12.9250, 77.5938,
         "11th Main, Jayanagar 4th Block", TicketStatus.RESOLVED, 10, 28,
         "Leaf litter and dry waste pile near park entrance.", Language.KN, 0.86),
        ("CS-2026-S00014", Category.POTHOLE, Severity.MEDIUM, "Jayanagar", 12.9308, 77.5838,
         "South End Circle Approach, Jayanagar 3rd Block", TicketStatus.SUBMITTED, 108, None,
         "Sunken utility trench creating sharp pothole.", Language.EN, 0.91),
        ("CS-2026-S00015", Category.DRAINAGE, Severity.MEDIUM, "Jayanagar", 12.9196, 77.5902,
         "9th Block East End Main Road, Jayanagar", TicketStatus.UNDER_REVIEW, 114, None,
         "Silt-choked roadside storm grate.", Language.KN, 0.83),

        # Malleshwaram (3)
        ("CS-2026-S00016", Category.STREETLIGHT, Severity.LOW, "Malleshwaram", 13.0031, 77.5643,
         "Margosa Road 8th Cross, Malleshwaram", TicketStatus.RESOLVED, 12, 32,
         "Flickering LED streetlight fixture outside market.", Language.KN, 0.84),
        ("CS-2026-S00017", Category.WATER_LEAK, Severity.MEDIUM, "Malleshwaram", 13.0068, 77.5712,
         "Sampige Road 15th Cross, Malleshwaram", TicketStatus.SUBMITTED, 120, None,
         "Slow underground water seepage wetting pavement.", Language.EN, 0.80),
        ("CS-2026-S00018", Category.OTHER_CIVIC, Severity.LOW, "Malleshwaram", 12.9985, 77.5690,
         "Sankey Tank Bund Road, Malleshwaram", TicketStatus.RESOLVED, 16, 48,
         "Fallen tree branch obstructing walkway.", Language.EN, 0.95),
    ]

    tickets: list[dict] = []
    for (
        tid,
        cat,
        sev,
        ward,
        lat,
        lng,
        addr,
        status,
        created_h,
        resolved_h,
        summary,
        lang,
        conf,
    ) in raw_items:
        created_at = _ts(created_h)
        resolved_at = _ts(resolved_h) if resolved_h is not None else None
        updated_at = resolved_at or _ts(created_h + 2)
        tickets.append(
            {
                "ticket_id": tid,
                "category": cat.value,
                "severity": sev.value,
                "department": DEPARTMENTS[cat],
                "summary_en": summary,
                "detected_language": lang.value,
                "review_status": ReviewStatus.OK.value,
                "confidence": conf,
                "status": status.value,
                "ward": ward,
                "is_sample": True,
                "lat": lat,
                "lng": lng,
                "location_source": "seed",
                "readable_address": addr,
                "citizen_text": None,
                "photo_url": None,
                "duplicate_flag": False,
                "possible_duplicate_ids": [],
                "created_at": created_at,
                "updated_at": updated_at,
                "resolved_at": resolved_at,
            }
        )
    return tickets
