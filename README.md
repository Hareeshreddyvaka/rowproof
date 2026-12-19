# RowProof

**Can the back row read your slide?** RowProof helps presenters spot a hard-to-read detail, turn it into a close-up, and check the result with an audience. It runs in the browser. Your slides stay on your device.

[**Open RowProof**](https://rowproof.amplify.app) · [Try a classroom](https://rowproof.amplify.app/#room=Classroom&h=1.5&rows=2%2C4.5%2C7.5) · [Run locally](#run-locally) · [Amplify skill evidence](competition/AMPLIFY-SKILL.md)

[![RowProof showing the 3D heatmap. The workshop code meets the size target in the first four rows of the lecture hall.](media/heatmap.png)](https://rowproof.amplify.app)

## Try it in 30 seconds

1. Open the [live demo](https://rowproof.amplify.app). Look for the **workshop code** at the bottom left of the sample slide.
2. Choose **Heatmap**. The sample meets the target in **4 of 9 rows**. Select row 4, then row 5. The target jumps from 1.5% to 2% while the digits stay at 1.85% of the slide height.
3. Choose **Create close-up**. The larger digits occupy **5.97%** of the slide height and clear the target in **9 of 9 rows**. Open **Compare slides** and drag the divider to see both versions.
4. Close the comparison and choose **Download close-up**. Add the PNG after the original slide so the audience keeps the context. Choose **Seat view** to inspect the result from the front, middle or back row.

## Read the seat heatmap

The [3D room](src/auditorium.ts) has nine rows with 14 illustrative seats per row. Each seat in a row uses the same screen distance. The [coverage calculation](src/heatmap.ts) uses your front, middle and back distances for rows 1, 5 and 9. It divides each of the two gaps into four equal steps. Every intermediate row is labeled **Estimated**.

Green chairs and check marks mean the measured letter meets the size target. Coral chairs and dashes flag a shortfall. The sample goes from 56 to 126 modeled seats meeting the target. Only an audience test can tell you how many people actually read the code.

- Select a seat, use the arrow buttons, or focus the numbered rows and press **↑**, **↓**, **Home** or **End**. The readout gives the selected distance and size target.
- In the heatmap, **Create close-up** targets the back row. In the [seat view](media/rowproof.png), it targets the selected row. The same crop stays visible when you change seats. Choose **View original** to plan another crop.
- If WebGL is unavailable, the interactive 2D map keeps the same calculations and controls. All slide processing stays in the browser.

<details>
<summary>See the before-and-after comparison</summary>

![The workshop code on the original slide and the enlarged detail separated by a draggable divider.](media/comparison.png)

Drag with a mouse or touch, or focus the slider and use the arrow keys. **Home** shows the full close-up and **End** shows the original. **Split** centers the divider. The divider never appears in the exported PNG.

</details>

## Check your own presentation

| Task | How to do it |
| --- | --- |
| Measure the room | In **Room setup**, enter the height of the projected image without black bars, plus the distance to each row in metres. You can also start from a preset. |
| Check a detail | Choose **Upload slide**. Drop, paste or browse for a PNG, JPEG or WebP up to 20 MB. Draw a box around a detail, keeping units and labels in frame. |
| Measure a letter | Drag the ruler from the top to the bottom of a capital letter or digit, or enter its height in whole pixels. Apply the slide and check the farthest row. |
| Share a venue | **Share room** creates a link with the room name and dimensions. Use an alias if the venue is confidential. Images and test results stay out of the link. |
| Check with an audience | Project **Room test** at the same 16:9 size. Ask everyone to write down eight four-digit codes. Tally correct answers, then save the CSV before closing the dialog. |

## What the estimate means

For an image **2 m** tall viewed from **11 m**, the distance-to-height ratio is **5.5**. The [AVIXA basic viewing table](https://www.avixa.org/resources/display-image-size-calculators/learn-more-about-display-size) gives a target of **3%**. On a 1080 px slide that means at least **33 whole pixels** of visible letter height. A 20 px digit occupies only 1.85%.

The camera illustrates a seat change. The calculation uses the room measurements and the selected letter. It covers ratios from 0.8 to 10, using the smaller target at a shared boundary. Glare, contrast, vision and projector focus still matter.

The room test compares the original letter height with the target height, which can differ from the exported crop. Each participant gets four attempts at each size. The CSV reports counts, and the app shows the difference in accuracy in percentage points.

## Run locally

Use Node.js 24 LTS and npm. The simulator needs no AWS credentials, environment file or database.

```sh
git clone https://github.com/Hareeshreddyvaka/rowproof.git
cd rowproof
npm ci
npm run dev
```

Open the URL printed by Vite. For a production build, run `npm run build` followed by `npm run preview`.

## How it works

- **Scene** · [Three.js auditorium](src/auditorium.ts) and [camera controls](src/RoomView.tsx) load separately from the React interface. The scene renders on demand. If WebGL or the 3D bundle is unavailable, a 2D preview keeps editing and export usable.
- **Measurement** · [Room geometry](src/room.ts) determines the target. The [editor](src/SlideEditor.tsx) fits the full input into a 16:9 canvas up to 3840 × 2160. Measure in these working pixels.
- **Export** · The [crop planner](src/slides.ts) preserves the selected region and caps magnification at 8×. It warns when the target cannot be reached. Enlarging a low-resolution source cannot recover lost detail.
- **Audience test** · The [round generator and scorer](src/roomTestLogic.ts) balance digit frequencies across the two sizes. Only anonymous counts are entered.
- **Hosting** · AWS Amplify Gen 3 serves a static Vite build. The production page uses local fonts and blocks background data connections. Room settings travel in the URL fragment.

## Hosting cost

The estimated hosting cost was **USD $0.00** as of December 18, 2026. Amplify Basic costs $0 per month. AWS reported $0.00 of CloudWatch usage charges and no separate Amplify charge. The December bill is pending.

The [hosting record](HOSTING.md) includes the 24-hour traffic measurement, the separate $0.01 billing lookup and instructions for checking the final invoice. Reuse the [traffic script](scripts/hosting_usage.py) to record new periods without calling Cost Explorer.

## Verify a change

```sh
npx playwright install --only-shell chromium firefox webkit
npm run verify
```

The full check runs unit tests, TypeScript, the production build, release file checks and browser tests. Screenshots stay in `.local/`. For a faster check during development, run `npm run test:run`.

| Command | What it checks |
| --- | --- |
| `npm run check:release` | Amplify configuration, expected public files, asset references and common credential patterns |
| `npm run check:browser` | Chromium 3D rendering, heatmap selection and coverage, comparison by mouse, touch and keyboard, PNG and CSV downloads, room links, mobile layout, privacy and fallback behavior |
| `npm run check:compat` | Firefox and WebKit image import, room validation, keyboard controls and layout |
| `npm run check:live -- https://rowproof.amplify.app` | Signed-out smoke test against the deployed app using the built-in sample |

## Deploy a preview on AWS Amplify

The [Amplify configuration](amplify.jsonc) supports a source build with `npm ci` and `npm run build`. To publish the output you tested locally, use the [Gen 3 CLI](https://docs.aws.amazon.com/cli/latest/reference/amplifygen3/deploy.html) with `--prebuilt`.

Use a current AWS CLI v2 and a deployment role in the intended account. For a fork, change `name` in `amplify.jsonc` to your own app name. Verify the account and existing apps before deploying. The first deploy can create the app and required IAM roles. The preview URL is public.

```sh
aws configure set region ap-south-1 --profile rowproof
npm run aws:login
npm run aws:status
aws amplifygen3 app list --profile rowproof
npm run build
npm run check:release
aws amplifygen3 deploy --env preview --prebuilt ./build --profile rowproof
```

The example uses Mumbai. If you already have an authenticated `rowproof` profile, keep its configured region and start with `npm run aws:status`. Open the **Visit** URL printed by Amplify and test a shared room link in a private browser window.

## Project and license

Built for **AWS Amplify Your Ideas** in **Workplace Efficiency** (`#workplace-efficiency`). See [how the Amplify skill informed the build](competition/AMPLIFY-SKILL.md).

[MIT license](LICENSE) · [Third-party notices](public/THIRD-PARTY-NOTICES.txt) · [Original sample artwork](src/art.ts)
