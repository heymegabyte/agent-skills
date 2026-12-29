"""Validate observed consecutive fixed 30-day UTC reset timestamps offline."""
import argparse
from datetime import datetime, timedelta, timezone


def utc_time(value):
    try:
        parsed = datetime.fromisoformat(value[:-1] + "+00:00" if value.endswith("Z") else value)
    except ValueError as exc:
        raise argparse.ArgumentTypeError("Expected ISO 8601 timestamp with UTC offset.") from exc
    if parsed.utcoffset() != timedelta(0):
        raise argparse.ArgumentTypeError("Supply explicit UTC timestamps ending in Z or +00:00.")
    return parsed.astimezone(timezone.utc)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("boundaries", nargs="+", type=utc_time)
    dates = parser.parse_args().boundaries
    if len(dates) < 3:
        parser.error("Supply at least three consecutive scheduled UTC boundaries.")
    for index, (start, end) in enumerate(zip(dates, dates[1:]), 1):
        if end - start != timedelta(days=30):
            parser.error(f"Interval {index} is {end - start}. Expected exactly 30 days.")
    print(f"Verified {len(dates) - 1} consecutive 30-day intervals in the supplied timestamps.")


if __name__ == "__main__":
    main()
