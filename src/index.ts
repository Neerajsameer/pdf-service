import express from "express";
import cors from "cors";
import { PDFService } from "./services/pdfService";

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    service: "pdf-service",
    timestamp: new Date().toISOString(),
  });
});

// HTML to PDF conversion endpoint
app.post("/convert", async (req, res) => {
  try {
    const { html, options } = req.body ?? {};

    if (!html) {
      return res.status(400).json({
        error: "HTML content is required",
        message: "Please provide HTML content in the request body",
      });
    }

    console.log("Converting HTML to PDF...");

    const pdfBuffer = await PDFService.convertHTMLToPDF(html, options);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'inline; filename="document.pdf"');
    res.setHeader("Content-Length", pdfBuffer.length);

    res.send(pdfBuffer);
  } catch (error) {
    console.error("PDF conversion error:", error);
    res.status(500).json({
      error: "PDF conversion failed",
      message: error instanceof Error ? error.message : "Unknown error occurred",
    });
  }
});

// Template-based PDF generation endpoint
app.post("/generate", async (req, res) => {
  try {
    const { template, data, options } = req.body;

    if (!template || !data) {
      return res.status(400).json({
        error: "Template and data are required",
        message: "Please provide template name and data in the request body",
      });
    }

    console.log(`Generating PDF from template: ${template}`);
    const pdfBuffer = await PDFService.generateFromTemplate(template, data, options);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'inline; filename="document.pdf"');
    res.setHeader("Content-Length", pdfBuffer.length);

    res.send(pdfBuffer);
  } catch (error) {
    console.error("Template PDF generation error:", error);
    res.status(500).json({
      error: "Template PDF generation failed",
      message: error instanceof Error ? error.message : "Unknown error occurred",
    });
  }
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Unhandled error:", err);
  res.status(500).json({
    error: "Internal server error",
    message: "An unexpected error occurred",
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: "Not found",
    message: "The requested endpoint does not exist",
  });
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("SIGTERM received, shutting down gracefully...");
  await PDFService.close();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.log("SIGINT received, shutting down gracefully...");
  await PDFService.close();
  process.exit(0);
});

app.listen(PORT, () => {
  console.log(`PDF Service running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Convert endpoint: http://localhost:${PORT}/convert`);
  console.log(`Generate endpoint: http://localhost:${PORT}/generate`);
});
