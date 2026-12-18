# RowProof hosting costs

**Estimated hosting cost to date · USD $0.00**

Checked December 18, 2026 at 17:35 UTC for the [live app](https://rowproof.amplify.app) and its preview in Mumbai (`ap-south-1`). The December bill was still open. This is a dated estimate for RowProof.

## What AWS reported

RowProof serves a prebuilt static site on [Amplify Gen 3 Basic](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html). The browser handles slide editing, 3D rendering, room tests and downloads. The app uses the included Amplify domain and has no application backend.

| Item | Evidence for December 17–18, 2026 UTC |
| --- | --- |
| Amplify hosting | The Basic plan costs $0 per month. Cost Explorer returned no separate Amplify line. |
| CloudWatch | The account’s CloudWatch usage showed $0.00 on both days. AWS bills logs separately. The service total covers the account. |
| Credits | No credit line appeared for either service. No credit was deducted from the estimate. |
| Reporting expense | One [Cost Explorer API request](https://aws.amazon.com/aws-cost-management/aws-cost-explorer/pricing/) has a $0.01 list price. This one-time lookup is excluded from hosting. |

The billing check used daily unblended costs grouped by service and charge type, from December 17 inclusive to December 19 exclusive. Both days were marked estimated. December 18 was still in progress and new usage can appear later.

## Observed traffic

The 24-hour window starts **December 17, 2026 at 17:00 UTC** and ends **December 18 at 17:00 UTC** (exclusive). It includes the launch and verification checks. Each asset request counts separately. These counts cannot establish how many people used the app.

| Environment | Web requests | Bytes sent |
| --- | ---: | ---: |
| Production | 63 | 3,309,090 |
| Preview | 29 | 1,299,453 |
| **Combined** | **92** | **4,608,543** |

[CloudWatch](https://docs.aws.amazon.com/amplify/latest/userguide/monitoring-with-cloudwatch.html) provided the hourly sums for `WebRequests` and `WebDataTransferOut` in `AWS/AmplifyGen3`. The filters were `AppName=rowproof` and each `EnvironmentName`. Basic includes one million CDN requests and 100 GB of data transfer per month across the account. Check [Amplify plan usage](https://console.aws.amazon.com/amplifygen3/plan/usage?region=ap-south-1) for the account totals. The traffic table describes this app only.

## Repeat the measurement

With Python 3, AWS CLI v2 and a signed-in `rowproof` profile with CloudWatch read access, run this command from the repository root.

```sh
python scripts/hosting_usage.py 2026-12-17T17:00Z 2026-12-18T17:00Z
```

Use whole UTC hours and an exclusive end up to 31 days after the start. For a continuous record, start the next window at the previous end. The [script](scripts/hosting_usage.py) makes four CloudWatch statistics requests and never calls Cost Explorer. It saves a timestamped JSON file under `output/costs/`, which Git ignores. A missing series produces `null` for that metric and its total. Check the profile, dates, region and data availability before quoting a result.

## Confirm the final cost

1. Open [Billing and Cost Management → Bills](https://console.aws.amazon.com/billing/home#/bills), select December 2026, and check the [billing status](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/getting-viewing-bill.html). Keep the estimate until the status changes from **Pending** to **Issued**.
2. Under **Charges by service**, check Amplify and any related services, including CloudWatch. Record usage charges, credits, refunds and applicable taxes separately. Count only costs attributable to RowProof. Mark shared costs as unallocated if an app breakdown is unavailable.
3. Record the period, currency, status and amount before credits. Subtract attributable credits and refunds once and add applicable tax to obtain the net cost. Keep any reporting expense separate. Save the supporting bill privately and append the verified figures here without account identifiers.

| Billing month | Status | Before credits | Credits applied | Net hosting cost | Checked UTC |
| --- | --- | ---: | ---: | ---: | --- |
| December 2026 | Estimated | $0.00 | $0.00 | $0.00 | December 18, 17:35 |
