# Postguard

Postguard is a browser-based phishing email analyzer. Paste the subject, body, and any original headers you have. It highlights common warning signs such as sender and reply-to mismatches, reported authentication failures, requests for sensitive information, pressure, and unusual links.

Analysis runs in your browser. The app does not send or store the pasted text, open links, or fetch external reputation data. Treat the result as a starting point. Pasted headers can be forged and a low concern rating does not establish that a message is safe.

## Development

From the repository root, serve the static files with Python 3:

```sh
python3 -m http.server 3000 --bind 0.0.0.0
```

Run the analyzer tests with Node.js 22 or newer:

```sh
node --test
```

## GitHub Pages

Under **Settings → Pages**, select **Deploy from a branch**, then choose **main** and **/ (root)**. GitHub displays the published URL in the Pages settings when the deployment finishes. The app has no build step, runtime dependencies, or secrets.
