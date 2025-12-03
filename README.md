# PDF Microservice

A dedicated microservice for HTML to PDF conversion using Puppeteer. This service runs independently from the main API to prevent blocking and can be scaled separately.

## Features

- HTML to PDF conversion
- **Tailwind CSS support** - Automatically injects Tailwind CSS for styled PDFs
- Template-based PDF generation
- Configurable PDF options (format, margins, etc.)
- Health check endpoint
- Error handling and logging

## API Endpoints

### Health Check

```
GET /health
```

Returns service health status.

### HTML to PDF Conversion

```
POST /convert
Content-Type: application/json

{
  "html": "<html>...</html>",
  "options": {
    "format": "A4",
    "printBackground": true,
    "landscape": false,
    "includeTailwind": true,
    "margin": {
      "top": "15mm",
      "right": "15mm",
      "bottom": "15mm",
      "left": "15mm"
    }
  }
}
```

### Template-based PDF Generation

```
POST /generate
Content-Type: application/json

{
  "template": "purchase-order",
  "data": {
    "poNumber": "PO-2024-001",
    "date": "10/28/2024",
    "items": [...],
    "grandTotal": "$100.00"
  },
  "options": {
    "format": "A4",
    "printBackground": true
  }
}
```

## Installation

```bash
# Install dependencies
pnpm install

# Build the service
pnpm run build

# Start the service
pnpm start

# Development mode
pnpm run dev
```

## Environment Variables

- `PORT`: Service port (default: 3001)

## Usage from Main API

```typescript
import axios from "axios";

const PDF_SERVICE_URL = process.env.PDF_SERVICE_URL || "http://localhost:3001";

// Convert HTML to PDF
const response = await axios.post(
  `${PDF_SERVICE_URL}/convert`,
  {
    html: "<html>...</html>",
    options: { format: "A4" },
  },
  { responseType: "arraybuffer" }
);

// Generate from template
const response = await axios.post(
  `${PDF_SERVICE_URL}/generate`,
  {
    template: "purchase-order",
    data: {
      /* template data */
    },
    options: { format: "A4" },
  },
  { responseType: "arraybuffer" }
);
```

## Tailwind CSS Support

The service automatically injects Tailwind CSS into your HTML content to enable styling. This is enabled by default but can be controlled via the `includeTailwind` option.

### Example with Tailwind CSS

```html
<div class="bg-blue-500 text-white p-4 rounded-lg">
  <h1 class="text-2xl font-bold">Styled with Tailwind</h1>
  <p class="text-blue-100">This will be styled in the PDF!</p>
</div>
```

### Disabling Tailwind CSS

If you want to disable Tailwind CSS injection:

```json
{
  "html": "<html>...</html>",
  "options": {
    "includeTailwind": false
  }
}
```

## Testing

```bash
# Run the test script
node test.js

# Test Tailwind CSS support specifically
node test-tailwind.js
```

This will test all endpoints and generate sample PDFs, including a test with Tailwind CSS styling.
