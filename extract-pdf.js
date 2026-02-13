const fs = require('fs');
const pdf = require('pdf-parse');
const path = require('path');

const filePath = path.join(__dirname, 'public/datasets/DOC-20260131-WA0002..pdf');
const dataBuffer = fs.readFileSync(filePath);

pdf(dataBuffer).then(function (data) {
    console.log('--- METADATA ---');
    console.log('Pages:', data.numpages);
    console.log('Info:', data.info);
    console.log('--- TEXT START ---');
    console.log(data.text);
    console.log('--- TEXT END ---');
}).catch(err => {
    console.error('Error:', err);
});
