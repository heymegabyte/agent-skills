"""Compare observed scheduled boundaries. Never use a forecast to grant credit."""
import argparse
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


def instant(value):
    ts = datetime.fromisoformat(value[:-1] + "+00:00" if value.endswith("Z") else value)
    if ts.utcoffset() is None:
        raise ValueError("Expected a timestamp with an explicit UTC offset")
    return ts.astimezone(timezone.utc)


def compare(values, mode="fixed", zone="UTC"):
    if len(values) < 3:
        raise ValueError("Supply at least three consecutive scheduled boundaries")
    dates = [instant(x) for x in values]
    tz = ZoneInfo(zone)
    for index, (start, end) in enumerate(zip(dates, dates[1:]), 1):
        if mode == "fixed":
            expected = start + timedelta(days=30)
        elif mode == "calendar":
            local = start.astimezone(tz)
            if (local.day, local.hour, local.minute, local.second, local.microsecond) != (1, 0, 0, 0, 0):
                raise ValueError("Expected the start of a local calendar month")
            expected = local.replace(year=local.year + (local.month == 12),
                                     month=local.month % 12 + 1).astimezone(timezone.utc)
        else:
            raise ValueError("Unknown reset policy")
        if end != expected:
            raise ValueError(f"Interval {index} disagrees with the {mode} schedule")
    return len(dates) - 1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=["fixed", "calendar"], default="fixed")
    parser.add_argument("--zone", default="UTC", help="IANA billing zone for first-of-month resets")
    parser.add_argument("boundaries", nargs="+")
    args = parser.parse_args()
    try:
        n = compare(args.boundaries, args.mode, args.zone)
    except (ValueError, ZoneInfoNotFoundError, OverflowError) as exc:
        parser.error(str(exc))
    print(f"Verified {n} supplied {args.mode} intervals. Current provider credit remains unverified.")
