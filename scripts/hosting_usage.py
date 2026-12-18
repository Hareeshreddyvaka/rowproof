"""Save a private snapshot of RowProof traffic. No billing API calls."""

import argparse
import json
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path


def utc_hour(value):
    try:
        return datetime.strptime(value, "%Y-%m-%dT%H:00Z").replace(tzinfo=timezone.utc)
    except ValueError as error:
        raise argparse.ArgumentTypeError("Use a UTC hour such as 2026-12-17T17:00Z") from error


def read_metric(args, environment, metric, unit):
    result = subprocess.run([
        "aws", "cloudwatch", "get-metric-statistics",
        "--namespace", "AWS/AmplifyGen3", "--metric-name", metric,
        "--dimensions", "Name=AppName,Value=rowproof",
        f"Name=EnvironmentName,Value={environment}",
        "--start-time", args.start.isoformat(), "--end-time", args.end.isoformat(),
        "--period", "3600", "--statistics", "Sum",
        "--profile", args.profile, "--region", "ap-south-1",
        "--output", "json", "--no-cli-pager",
    ], stdout=subprocess.PIPE, check=True, text=True)
    points = json.loads(result.stdout)["Datapoints"]
    if any(point["Unit"] != unit for point in points):
        raise ValueError(f"Unexpected unit for {metric}: {set(p['Unit'] for p in points)}")
    # An idle environment and missing telemetry can both return an empty list.
    return sum(point["Sum"] for point in points) if points else None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("start", type=utc_hour, help="First UTC hour, inclusive")
    parser.add_argument("end", type=utc_hour, help="End UTC hour, exclusive")
    parser.add_argument("--profile", default="rowproof")
    args = parser.parse_args()
    now = datetime.now(timezone.utc)
    if not timedelta(0) < args.end - args.start <= timedelta(days=31) or args.end > now:
        parser.error("Choose a completed window of up to 31 days")

    metrics = {"WebRequests": "Count", "WebDataTransferOut": "Bytes"}
    usage = {
        env: {key: read_metric(args, env, key, unit) for key, unit in metrics.items()}
        for env in ("production", "preview")
    }
    totals = {}
    for key in metrics:
        values = [row[key] for row in usage.values()]
        totals[key] = None if None in values else sum(values)
    report = {
        "app": "rowproof", "region": "ap-south-1", "captured": now.isoformat(),
        "start": args.start.isoformat(), "endExclusive": args.end.isoformat(),
        "units": metrics, "environments": usage, "totals": totals,
    }
    directory = Path(__file__).resolve().parents[1] / "output" / "costs"
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / f"traffic-{now:%Y%m%dT%H%M%S}Z.json"
    with path.open("x", encoding="utf-8") as file:
        json.dump(report, file, indent=2)
    print(json.dumps(report, indent=2))
    print(f"Saved output/costs/{path.name}")


if __name__ == "__main__":
    main()
