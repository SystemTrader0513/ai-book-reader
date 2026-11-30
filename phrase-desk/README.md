# Card Notification configuration Center

An English-language bank notification template builder with an HSBC-inspired red, black and white colour palette.

Open `dist/index.html` directly, or run `python3 -m http.server 8765 --directory dist`.

Type `@surname`, `@card` or `@limit` to find a variable. Use the arrow keys and Enter/Tab to insert it, or select a field from the variable library. Templates store `{{variable.key}}` placeholders and show a live customer preview using editable sample data.

Includes 18 variables and four sample notification scenarios. Drafts and sample values are stored in this browser. Existing built-in Chinese drafts migrate to English; user-authored content and customised sample values are preserved. No customer database or notification delivery service is connected.

Copy the template or preview, or export a JSON template with its variable definitions. Invalid placeholders, unfinished @ references and missing sample values are reported before export.

Run tests: `node --test tests/core.test.cjs`.

HSBC logo asset: https://www.hsbc.com/-/files/hsbc/header/hsbc-logo-200x25.svg
