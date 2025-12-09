import fs from "fs/promises";
import path from "path";
import puppeteer, { Browser } from "puppeteer-core";

export interface PDFOptions {
  format?: "A4" | "A3" | "Letter";
  margin?: {
    top?: string;
    right?: string;
    bottom?: string;
    left?: string;
  };
  printBackground?: boolean;
  landscape?: boolean;
  scale?: number;
  includeTailwind?: boolean;
}

export class PDFService {
  private static instance: PDFService;
  private browser: Browser | null = null;

  private constructor() {}

  public static getInstance(): PDFService {
    if (!PDFService.instance) {
      PDFService.instance = new PDFService();
    }
    return PDFService.instance;
  }

  private async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      // Try to use system Chrome first, fallback to bundled Chrome
      const launchOptions: any = {
        headless: true,
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
          "--disable-accelerated-2d-canvas",
          "--no-first-run",
          "--no-zygote",
          "--disable-gpu",
          "--disable-web-security",
          "--disable-features=VizDisplayCompositor",
        ],
      };

      // Check environment variable first (useful for Docker deployments)
      if (process.env.PUPPETEER_EXECUTABLE_PATH) {
        launchOptions.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
        console.log(`Using Chrome from environment: ${launchOptions.executablePath}`);
      } else {
        // Try to find system Chrome on macOS, Linux, and Docker
        const possibleChromePaths = [
          "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
          "/Applications/Chromium.app/Contents/MacOS/Chromium",
          "/usr/bin/chromium",
          "/usr/bin/chromium-browser",
          "/usr/bin/google-chrome",
          "/Applications/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
        ];

        for (const chromePath of possibleChromePaths) {
          try {
            const fs = require("fs");
            if (fs.existsSync(chromePath)) {
              launchOptions.executablePath = chromePath;
              console.log(`Using Chrome at: ${chromePath}`);
              break;
            }
          } catch (error) {
            // Continue to next path
          }
        }

        if (!launchOptions.executablePath) {
          console.warn("No system Chrome found, trying to use bundled Chrome...");
        }
      }

      this.browser = await puppeteer.launch(launchOptions);
    }
    return this.browser;
  }

  public static async convertHTMLToPDF(html: string, options?: PDFOptions): Promise<Buffer> {
    const service = PDFService.getInstance();
    return service._convertHTMLToPDF(html, options);
  }

  private injectExternalResources(html: string, includeTailwind: boolean): string {
    let resources = "";

    // Tailwind CSS
    if (includeTailwind && !(html.includes("tailwindcss") || html.includes("@tailwind"))) {
      resources += `
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
      tailwind.config = {
        theme: {
          extend: {}
        }
      }
    </script>`;
    }

    // KaTeX CSS
    if ((html.includes('class="katex"') || html.includes("katex-html")) && !html.includes("katex.min.css")) {
      resources += `
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">`;
    }

    if (!resources) {
      return html;
    }

    // Inject resources
    if (html.includes("<head>")) {
      return html.replace("<head>", `<head>${resources}`);
    } else if (html.includes("<body>")) {
      return html.replace("<body>", `<head>${resources}</head><body>`);
    } else {
      // If no proper HTML structure, wrap the content
      return `<!DOCTYPE html>
        <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>PDF Document</title>
              ${resources}
            </head>
          <body>
            ${html}
          </body>
        </html>`;
    }
  }

  private async _convertHTMLToPDF(html: string, options?: PDFOptions): Promise<Buffer> {
    const browser = await this.getBrowser();
    const page = await browser.newPage();

    try {
      // Inject Tailwind CSS if requested (default: true)
      // Inject external resources (Tailwind, KaTeX) if needed
      const processedHtml = this.injectExternalResources(html, options?.includeTailwind !== false);

      await page.setContent(processedHtml, {
        waitUntil: "networkidle0",
        timeout: 30000,
      });

      const pdfBuffer = await page.pdf({
        format: options?.format || "A4",
        printBackground: options?.printBackground !== false,
        landscape: options?.landscape || false,
        scale: options?.scale || 1,
        margin: options?.margin || { top: "8mm", right: "8mm", bottom: "8mm", left: "8mm" },
      });

      return Buffer.from(pdfBuffer);
    } catch (error) {
      throw new Error(`Failed to convert HTML to PDF: ${error}`);
    } finally {
      await page.close();
    }
  }

  public static async generateFromTemplate(templateName: string, data: any, options?: PDFOptions): Promise<Buffer> {
    const service = PDFService.getInstance();
    return service._generateFromTemplate(templateName, data, options);
  }

  private async _generateFromTemplate(templateName: string, data: any, options?: PDFOptions): Promise<Buffer> {
    try {
      // Get the template path
      const templatePath = path.join(__dirname, "..", "..", "templates", `${templateName}.html`);

      // Check if template exists
      try {
        await fs.access(templatePath);
      } catch (error) {
        throw new Error(`Template '${templateName}' not found at ${templatePath}`);
      }

      // Render the template with data
      const htmlContent = await this.renderTemplate(templatePath, data);

      // Convert to PDF (Tailwind CSS will be injected automatically)
      return await this._convertHTMLToPDF(htmlContent, options);
    } catch (error) {
      throw new Error(`Failed to generate PDF from template: ${error}`);
    }
  }

  private async renderTemplate(templatePath: string, data: any): Promise<string> {
    try {
      const templateContent = await fs.readFile(templatePath, "utf-8");

      // Simple template engine - replace {{variable}} with data
      let renderedHtml = templateContent;

      // Replace simple variables
      Object.keys(data).forEach((key) => {
        if (typeof data[key] === "string" || typeof data[key] === "number") {
          const regex = new RegExp(`{{${key}}}`, "g");
          renderedHtml = renderedHtml.replace(regex, String(data[key]));
        }
      });

      // Handle array data (items)
      if (data.items && Array.isArray(data.items)) {
        const itemsHtml = data.items
          .map(
            (item: any) => `
          <tr>
            <td>${item.itemNumber || ""}</td>
            <td>${item.description || ""}</td>
            <td>${item.unit || ""}</td>
            <td>${item.quantity || ""}</td>
            <td>${item.unitPrice || ""}</td>
            <td>${item.total || ""}</td>
          </tr>
        `
          )
          .join("");

        renderedHtml = renderedHtml.replace("{{#each items}}", "");
        renderedHtml = renderedHtml.replace("{{/each}}", "");
        renderedHtml = renderedHtml.replace("{{#each items}}", itemsHtml);
      }

      return renderedHtml;
    } catch (error) {
      throw new Error(`Failed to render template: ${error}`);
    }
  }

  public static async close(): Promise<void> {
    const service = PDFService.getInstance();
    if (service.browser) {
      await service.browser.close();
      service.browser = null;
    }
  }
}
