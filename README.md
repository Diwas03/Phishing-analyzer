# Risk Register Dashboard

Track risks, owners, due dates, and mitigation plans. The register supports adding, editing, deleting, searching, and filtering risks. The dashboard loads four labeled sample risks once, including into existing nonempty registers that have no samples. You can edit or delete them. Select **Load sample risks** to add any missing examples alongside your own records.

The risk score is likelihood multiplied by impact, each on a scale from 1 to 5. Scores 1–5 are Low, 6–11 Medium, 12–19 High, and 20–25 Critical. The summary treats Open and In progress risks as active.

Records are stored in the current browser. Use **Export CSV** to download the full register for use in a spreadsheet. Records are not synced across devices or shared with other visitors.

## Development

From this directory, run `python3 -m http.server 3000` and open the local server on port 3000. The site uses plain HTML, CSS, and JavaScript with no build step.

## GitHub Pages

Publish the root of the default branch.
