const fs = require('fs');
const PDFParser = require("pdf2json");
const path = require('path');

const filePath = path.join(__dirname, 'public/datasets/DOC-20260131-WA0002..pdf');
const pdfParser = new PDFParser();

pdfParser.on("pdfParser_dataError", errData => console.error(errData.parserError));
pdfParser.on("pdfParser_dataReady", pdfData => {
    fs.writeFileSync('pdf-dump.json', JSON.stringify(pdfData, null, 2));
    console.log('Dumped to pdf-dump.json');
});

pdfParser.loadPDF(filePath);
