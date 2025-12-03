const fs = require("fs");
const path = require("path");

// Simple test script to verify Tailwind CSS support
async function testTailwindSupport() {
  try {
    // Read the test HTML file
    const htmlContent = fs.readFileSync(path.join(__dirname, "test-tailwind.html"), "utf8");

    // Import the PDF service (assuming it's built)
    const { PDFService } = require("./dist/services/pdfService");

    console.log("Testing Tailwind CSS support...");
    console.log("Converting HTML with Tailwind classes to PDF...");

    // Convert HTML to PDF with Tailwind CSS support
    const pdfBuffer = await PDFService.convertHTMLToPDF(htmlContent, {
      format: "A4",
      printBackground: true,
      includeTailwind: true, // This is the default, but being explicit
    });

    // Save the PDF
    const outputPath = path.join(__dirname, "test-output.pdf");
    fs.writeFileSync(outputPath, pdfBuffer);

    console.log(`✅ PDF generated successfully: ${outputPath}`);
    console.log("The PDF should display Tailwind CSS styles correctly.");

    // Test without Tailwind CSS
    console.log("\nTesting without Tailwind CSS...");
    const pdfBufferNoTailwind = await PDFService.convertHTMLToPDF(htmlContent, {
      format: "A4",
      printBackground: true,
      includeTailwind: false,
    });

    const outputPathNoTailwind = path.join(__dirname, "test-output-no-tailwind.pdf");
    fs.writeFileSync(outputPathNoTailwind, pdfBufferNoTailwind);

    console.log(`✅ PDF generated without Tailwind: ${outputPathNoTailwind}`);
    console.log("Compare the two PDFs to see the difference.");
  } catch (error) {
    console.error("❌ Test failed:", error.message);
    console.log("\nMake sure to build the project first:");
    console.log("pnpm run build");
  }
}

// Run the test
testTailwindSupport();
