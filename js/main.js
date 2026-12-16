const fileInput = document.getElementById("file-input");
const uploadArea = document.getElementById("upload-area");
const fileQueue = document.getElementById("file-queue");
const fileList = document.getElementById("file-list");
const fileCount = document.getElementById("file-count");
const clearFilesButton = document.getElementById("clear-files");
const addMoreButton = document.getElementById("add-more-files");
const convertButton = document.getElementById("convert-btn");
const statusMessage = document.getElementById("status-message");

const formatPicker = document.getElementById("format-picker");
const formatSearch = document.getElementById("format-search");
const formatCategories = document.getElementById("format-picker-categories");
const formatOptions = document.getElementById("format-options");
const closeFormatPicker = document.getElementById("close-format-picker");
const pickerNote = document.querySelector(".picker-note");

const settingsModal = document.getElementById("settings-modal");
const settingsFileName = document.getElementById("settings-file-name");
const closeSettings = document.getElementById("close-settings");

const resultSection = document.getElementById("result-section");
const resultList = document.getElementById("result-list");

// Global format selector. Reuses the existing file-card and format-picker styles.
const globalFormatRow = document.createElement("article");
globalFormatRow.className = "file-card global-format-card";
globalFormatRow.innerHTML = `
  <div class="file-convert-row">
    <span class="convert-label">CONVERT ALL TO</span>

    <div class="convert-controls">
      <button
        class="format-picker-trigger"
        id="global-format-trigger"
        type="button"
        title="Apply a format to all supported files"
      >
        <span>Convert to</span>
        <span class="chevron">▼</span>
      </button>
    </div>
  </div>
`;

fileList.parentNode.insertBefore(globalFormatRow, fileList);

const globalFormatButton = document.getElementById("global-format-trigger");

let selectedFiles = [];
let generatedResults = [];
let currentFileId = null;
let isGlobalFormatSelection = false;
let globalOutputFormat = null;
let isConverting = false;

const supportedImageInputs = new Set([
  "PNG",
  "JPG",
  "JPEG",
  "WEBP",
  "BMP"
]);

const imageOutputFormats = [
  {
    name: "PNG",
    extension: "png",
    mimeType: "image/png",
    description: "PNG image"
  },
  {
    name: "JPG",
    extension: "jpg",
    mimeType: "image/jpeg",
    description: "JPEG image",
    quality: 0.92
  },
  {
    name: "WEBP",
    extension: "webp",
    mimeType: "image/webp",
    description: "Web image",
    quality: 0.92
  }
];

const pdfOutputFormat = {
  name: "PDF",
  extension: "pdf",
  mimeType: "application/pdf",
  description: "PDF document"
};

const availableImageOutputFormats = [
  ...imageOutputFormats,
  pdfOutputFormat
];

const formatCatalog = [
  { name: "PDF", category: "Documents", description: "Portable document" },
  { name: "DOCX", category: "Documents", description: "Word document" },
  { name: "DOC", category: "Documents", description: "Word document" },
  { name: "TXT", category: "Documents", description: "Plain text" },

  { name: "PNG", category: "Images", description: "PNG image" },
  { name: "JPG", category: "Images", description: "JPEG image" },
  { name: "WEBP", category: "Images", description: "Web image" },

  { name: "MP3", category: "Audio", description: "MP3 audio" },
  { name: "WAV", category: "Audio", description: "WAV audio" },
  { name: "M4A", category: "Audio", description: "MPEG-4 audio" },
  { name: "AAC", category: "Audio", description: "AAC audio" },
  { name: "FLAC", category: "Audio", description: "Lossless audio" },

  { name: "MP4", category: "Videos", description: "MP4 video" },
  { name: "MOV", category: "Videos", description: "QuickTime video" },
  { name: "AVI", category: "Videos", description: "AVI video" },
  { name: "MKV", category: "Videos", description: "Matroska video" },

  { name: "XLSX", category: "Spreadsheets", description: "Excel workbook" },
  { name: "CSV", category: "Spreadsheets", description: "Spreadsheet data" },

  { name: "PPTX", category: "Presentations", description: "PowerPoint presentation" },
  { name: "ODP", category: "Presentations", description: "Open presentation" },

  { name: "ZIP", category: "Archives", description: "ZIP archive" },
  { name: "7Z", category: "Archives", description: "7-Zip archive" },

  { name: "EPUB", category: "E-books", description: "E-book format" },
  { name: "MOBI", category: "E-books", description: "Kindle e-book" }
];

const categoryIcons = {
  Documents: "📄",
  Images: "🖼️",
  Audio: "🎵",
  Videos: "🎬",
  Spreadsheets: "📊",
  Presentations: "📽️",
  Archives: "🗜️",
  "E-books": "📚",
  Unknown: "📁"
};


/* Basic file information */
function getExtension(filename) {
  const parts = filename.split(".");
  return parts.length > 1 ? parts.pop().toUpperCase() : "UNKNOWN";
}

function getCategory(extension) {
  const format = formatCatalog.find(item => item.name === extension);
  return format ? format.category : "Unknown";
}

function isSupportedImage(item) {
  return supportedImageInputs.has(item.extension);
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => {
    const characters = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return characters[character];
  });
}


/* File selection */
function addFiles(files) {
  if (isConverting) return;

  const newFiles = Array.from(files);

  newFiles.forEach(file => {
    const item = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      file,
      extension: getExtension(file.name),
      outputFormat: null
    };

    // New supported files inherit the current global format.
    if (globalOutputFormat && isSupportedImage(item)) {
      item.outputFormat = globalOutputFormat;
    }

    selectedFiles.push(item);
  });

  fileInput.value = "";
  statusMessage.textContent = "";

  if (selectedFiles.some(item => !isSupportedImage(item))) {
    statusMessage.textContent =
      "Image conversion is available now. Other file converters are coming later.";
  }

  renderFiles();
}

function renderFiles() {
  fileList.innerHTML = "";

  selectedFiles.forEach(item => {
    const category = getCategory(item.extension);
    const icon = categoryIcons[category] || categoryIcons.Unknown;
    const supported = isSupportedImage(item);

    const card = document.createElement("article");
    card.className = "file-card";

    card.innerHTML = `
      <div class="file-info-row">
        <div class="file-type-icon">${icon}</div>

        <div class="file-details">
          <div class="file-name" title="${escapeHTML(item.file.name)}">
            ${escapeHTML(item.file.name)}
          </div>

          <div class="file-meta">
            ${escapeHTML(item.extension)} · ${formatFileSize(item.file.size)}
          </div>
        </div>

        <span class="status-pill ${supported ? "" : "status-upcoming"}">
          ${supported ? "Ready" : "Coming soon"}
        </span>

        <button
          class="remove-file-button"
          type="button"
          data-action="remove"
          data-file-id="${item.id}"
          aria-label="Remove file"
        >×</button>
      </div>

      <div class="file-convert-row">
        <span class="convert-label">CONVERT TO</span>

        <div class="convert-controls">
          <button
            class="format-picker-trigger"
            type="button"
            data-action="format"
            data-file-id="${item.id}"
          >
            <span>${item.outputFormat || "Convert to"}</span>
            <span class="chevron">▼</span>
          </button>

          <button
            class="icon-button"
            type="button"
            data-action="settings"
            data-file-id="${item.id}"
            aria-label="Advanced settings"
            title="Advanced settings"
          >⚙</button>
        </div>
      </div>
    `;

    fileList.appendChild(card);
  });

  const count = selectedFiles.length;

  fileCount.textContent =
    `${count} ${count === 1 ? "file" : "files"}`;

  fileQueue.hidden = count === 0;

  const supportedFileCount = selectedFiles.filter(isSupportedImage).length;
  globalFormatRow.hidden = supportedFileCount === 0;
  globalFormatButton.disabled = isConverting || supportedFileCount === 0;
  globalFormatButton.querySelector("span").textContent =
    globalOutputFormat || "Convert to";

  const allFilesReady = selectedFiles.every(item =>
    isSupportedImage(item) && item.outputFormat
  );

  convertButton.disabled =
    count === 0 || !allFilesReady || isConverting;

  fileInput.disabled = isConverting;
  addMoreButton.disabled = isConverting;
  clearFilesButton.disabled = isConverting;
}


/* Format picker */
function openFormatPicker(fileId = null) {
  isGlobalFormatSelection = fileId === null;

  if (isGlobalFormatSelection) {
    if (!selectedFiles.some(isSupportedImage)) return;
  } else {
    const item = selectedFiles.find(file => file.id === fileId);
    if (!item) return;
  }

  currentFileId = fileId;

  document.getElementById("format-picker-title").textContent =
    isGlobalFormatSelection
      ? "Choose a format for all files"
      : "Choose an output format";

  formatSearch.value = "";

  renderFormatCategories();
  renderFormatOptions();

  formatPicker.hidden = false;
  formatSearch.focus();
}

function renderFormatCategories() {
  formatCategories.innerHTML = "";

  const item = selectedFiles.find(file => file.id === currentFileId);
  const hasSupportedFile = isGlobalFormatSelection
    ? selectedFiles.some(isSupportedImage)
    : item && isSupportedImage(item);

  if (!hasSupportedFile) {
    formatCategories.hidden = true;
    return;
  }

  formatCategories.hidden = false;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "category-filter active";
  button.textContent = "Images";

  formatCategories.appendChild(button);
}

function renderFormatOptions() {
  const item = selectedFiles.find(file => file.id === currentFileId);
  const hasSupportedFile = isGlobalFormatSelection
    ? selectedFiles.some(isSupportedImage)
    : item && isSupportedImage(item);
  const searchTerm = formatSearch.value.trim().toLowerCase();

  formatOptions.innerHTML = "";

  if (!hasSupportedFile) {
    formatOptions.innerHTML =
      `<p class="no-formats">
        This file type is not supported yet.
      </p>`;

    pickerNote.textContent =
      "More conversion engines will be added in future updates.";

    return;
  }

  pickerNote.textContent = isGlobalFormatSelection
    ? "This format will be applied to all supported image files. You can still change individual formats afterward."
    : "Images are processed in your browser. Multiple images selected as PDF will be combined into one document.";

  const filteredFormats = availableImageOutputFormats.filter(format =>
    format.name.toLowerCase().includes(searchTerm) ||
    format.description.toLowerCase().includes(searchTerm)
  );

  if (filteredFormats.length === 0) {
    formatOptions.innerHTML =
      `<p class="no-formats">No matching formats found.</p>`;
    return;
  }

  filteredFormats.forEach(format => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "format-option";
    button.dataset.format = format.name;

    button.innerHTML = `
      <strong>${format.name}</strong>
      <span>${format.description}</span>
    `;

    formatOptions.appendChild(button);
  });
}

function closePicker() {
  formatPicker.hidden = true;
  currentFileId = null;
  isGlobalFormatSelection = false;
}


/* Image conversion engine */
async function convertImage(file, outputFormat) {
  const output = imageOutputFormats.find(
    format => format.name === outputFormat
  );

  if (!output) {
    throw new Error("Unsupported output format.");
  }

  if (typeof createImageBitmap !== "function") {
    throw new Error("Your browser does not support this conversion method.");
  }

  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");

  try {
    canvas.width = image.width;
    canvas.height = image.height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Could not create the image canvas.");
    }

    if (output.name === "JPG") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }

    context.drawImage(image, 0, 0);

    // Try native WEBP encoding first.
    if (output.name === "WEBP") {
      const nativeBlob = await new Promise(resolve => {
        canvas.toBlob(
          resolve,
          "image/webp",
          output.quality
        );
      });

      // Use native encoding if the browser supports it.
      if (nativeBlob?.type === "image/webp") {
        return nativeBlob;
      }

      // Otherwise use the WebAssembly WEBP encoder.
      const imageData = context.getImageData(
        0,
        0,
        canvas.width,
        canvas.height
      );

      try {
        const webpModule = await import(
          "https://esm.sh/@jsquash/webp@1.5.0"
        );

        const encodedData = await webpModule.encode(imageData);
        const bytes = new Uint8Array(encodedData);

        // Verify that the output really is a WEBP file.
        const validWebP =
          bytes.length >= 12 &&
          bytes[0] === 0x52 &&
          bytes[1] === 0x49 &&
          bytes[2] === 0x46 &&
          bytes[3] === 0x46 &&
          bytes[8] === 0x57 &&
          bytes[9] === 0x45 &&
          bytes[10] === 0x42 &&
          bytes[11] === 0x50;

        if (!validWebP) {
          throw new Error("Invalid WEBP output.");
        }

        return new Blob([encodedData], {
          type: "image/webp"
        });

      } catch (error) {
        console.error("WEBP encoding error:", error);

        throw new Error(
          "Could not load or run the WEBP encoder. Check your internet connection and try again."
        );
      }
    }

    // Standard PNG and JPG conversion.
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        result => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error("Could not create the output file."));
          }
        },
        output.mimeType,
        output.quality
      );
    });

    if (blob.type !== output.mimeType) {
      throw new Error(
        `Your browser cannot export ${output.name} images.`
      );
    }

    return blob;

  } finally {
    image.close?.();
    canvas.width = 0;
    canvas.height = 0;
  }
}


/* PDF conversion engine */

async function embedImageForPdf(pdfDoc, file) {
  const extension = getExtension(file.name);

  // PDF-lib supports PNG directly.
  if (extension === "PNG") {
    return await pdfDoc.embedPng(
      await file.arrayBuffer()
    );
  }

  // PDF-lib supports JPG and JPEG directly.
  if (extension === "JPG" || extension === "JPEG") {
    return await pdfDoc.embedJpg(
      await file.arrayBuffer()
    );
  }

  // Convert WEBP and BMP to PNG first.
  if (extension === "WEBP" || extension === "BMP") {
    if (typeof createImageBitmap !== "function") {
      throw new Error("Your browser cannot process this image.");
    }

    const image = await createImageBitmap(file);
    const canvas = document.createElement("canvas");

    try {
      canvas.width = image.width;
      canvas.height = image.height;

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Could not create the image canvas.");
      }

      context.drawImage(image, 0, 0);

      const pngBlob = await new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Could not prepare the image for PDF."));
          }
        }, "image/png");
      });

      return await pdfDoc.embedPng(
        await pngBlob.arrayBuffer()
      );

    } finally {
      image.close?.();
      canvas.width = 0;
      canvas.height = 0;
    }
  }

  throw new Error("This image format cannot be added to a PDF.");
}

async function convertImagesToPdf(items) {
  // Load PDF-lib when it is needed.
  const { PDFDocument } = await import(
    "https://esm.sh/pdf-lib@1.17.1"
  );

  const pdfDoc = await PDFDocument.create();

  for (const item of items) {
    const embeddedImage = await embedImageForPdf(
      pdfDoc,
      item.file
    );

    // Use portrait or landscape A4 depending on the image.
    const isLandscape =
      embeddedImage.width > embeddedImage.height;

    const pageWidth = isLandscape ? 841.89 : 595.28;
    const pageHeight = isLandscape ? 595.28 : 841.89;

    const page = pdfDoc.addPage([
      pageWidth,
      pageHeight
    ]);

    const margin = 30;

    // Preserve the image's original proportions.
    const scale = Math.min(
      (pageWidth - margin * 2) / embeddedImage.width,
      (pageHeight - margin * 2) / embeddedImage.height
    );

    const imageWidth = embeddedImage.width * scale;
    const imageHeight = embeddedImage.height * scale;

    page.drawImage(embeddedImage, {
      x: (pageWidth - imageWidth) / 2,
      y: (pageHeight - imageHeight) / 2,
      width: imageWidth,
      height: imageHeight
    });
  }

  const pdfBytes = await pdfDoc.save();

  return new Blob([pdfBytes], {
    type: "application/pdf"
  });
}


/* Results */
function clearGeneratedResults() {
  generatedResults.forEach(result => {
    if (result.url) {
      URL.revokeObjectURL(result.url);
    }
  });

  generatedResults = [];
  resultList.innerHTML = "";
  resultSection.hidden = true;
}

function removeResultsForFile(fileId) {
  generatedResults = generatedResults.filter(result => {
    const belongsToFile =
      result.fileId === fileId ||
      result.fileIds?.includes(fileId);

    if (belongsToFile) {
      if (result.url) {
        URL.revokeObjectURL(result.url);
      }

      return false;
    }

    return true;
  });

  renderResults();
}

function renderResults() {
  resultList.innerHTML = "";

  generatedResults.forEach((result, index) => {
    const row = document.createElement("div");
    row.className = "result-item";

    const details = document.createElement("div");
    details.className = "result-details";

    const title = document.createElement("strong");
    title.textContent = result.fileName;

    const meta = document.createElement("span");
    meta.textContent = result.error
      ? `Conversion failed: ${result.error}`
      : `${result.format} · ${formatFileSize(result.size)}`;

    details.appendChild(title);
    details.appendChild(meta);
    row.appendChild(details);

    if (result.url) {
      const downloadLink = document.createElement("a");

      downloadLink.className = "download-button";
      downloadLink.dataset.resultIndex = index;
      downloadLink.href = result.url;
      downloadLink.download = result.fileName;
      downloadLink.textContent = "Download";

      row.appendChild(downloadLink);
    }

    resultList.appendChild(row);
  });

  resultSection.hidden = generatedResults.length === 0;
}

// Use the native share sheet on browsers that support sharing files.
resultList.addEventListener("click", async event => {
  const downloadLink = event.target.closest("a[data-result-index]");

  if (!downloadLink) return;

  const resultIndex = Number(downloadLink.dataset.resultIndex);
  const result = generatedResults[resultIndex];

  if (!result?.blob) return;

  // Keep normal download behavior if file sharing is unsupported.
  if (
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function"
  ) {
    return;
  }

  let file;

  try {
    file = new File([result.blob], result.fileName, {
      type: result.blob.type || "application/octet-stream"
    });
  } catch (error) {
    console.error("Could not prepare file for sharing:", error);
    return;
  }

  if (!navigator.canShare({ files: [file] })) {
    return;
  }

  // Prevent the Blob URL from opening in Safari.
  event.preventDefault();

  try {
    await navigator.share({
      files: [file],
      title: result.fileName
    });
  } catch (error) {
    // User cancellation is normal; only log other errors.
    if (error.name !== "AbortError") {
      console.error("File sharing failed:", error);
    }
  }
});


/* Convert all selected files */

async function convertAllFiles() {
  if (isConverting || convertButton.disabled) return;

  const filesToConvert = [...selectedFiles];

  clearGeneratedResults();

  isConverting = true;
  renderFiles();

  let successful = 0;
  let failed = 0;

  // Separate PDF images from normal image conversions.
  const pdfItems = filesToConvert.filter(
    item => item.outputFormat === "PDF"
  );

  const imageItems = filesToConvert.filter(
    item => item.outputFormat !== "PDF"
  );

  // Combine all images selected for PDF into one document.
  if (pdfItems.length > 0) {
    statusMessage.textContent =
      `Combining ${pdfItems.length} images into a PDF...`;

    const pdfFileName = pdfItems.length === 1
      ? `${pdfItems[0].file.name.replace(/\.[^.]+$/, "")}.pdf`
      : "converted-images.pdf";

    try {
      const blob = await convertImagesToPdf(pdfItems);
      const url = URL.createObjectURL(blob);

      generatedResults.push({
        fileIds: pdfItems.map(item => item.id),
        fileName: pdfFileName,
        format: "PDF",
        size: blob.size,
        blob,
        url
      });

      successful++;

    } catch (error) {
      console.error("PDF conversion error:", error);

      generatedResults.push({
        fileIds: pdfItems.map(item => item.id),
        fileName: pdfFileName,
        format: "PDF",
        error: error.message || "Unknown PDF conversion error"
      });

      failed++;
    }

    renderResults();
  }

  // Handle normal PNG, JPG and WEBP conversions.
  for (let index = 0; index < imageItems.length; index++) {
    const item = imageItems[index];

    statusMessage.textContent =
      `Converting ${index + 1} of ${imageItems.length}...`;

    try {
      const blob = await convertImage(
        item.file,
        item.outputFormat
      );

      const output = imageOutputFormats.find(
        format => format.name === item.outputFormat
      );

      const lastDot = item.file.name.lastIndexOf(".");
      const baseName = lastDot > 0
        ? item.file.name.slice(0, lastDot)
        : item.file.name;

      const outputFileName =
        `${baseName}.${output.extension}`;

      const url = URL.createObjectURL(blob);

      generatedResults.push({
        fileId: item.id,
        fileName: outputFileName,
        format: item.outputFormat,
        size: blob.size,
        blob,
        url
      });

      successful++;

    } catch (error) {
      generatedResults.push({
        fileId: item.id,
        fileName: item.file.name,
        format: item.outputFormat,
        error: error.message || "Unknown conversion error"
      });

      failed++;
    }

    renderResults();
  }

  isConverting = false;
  renderFiles();

  if (failed === 0) {
    statusMessage.textContent =
      `Successfully created ${successful} ${successful === 1 ? "file" : "files"}.`;
  } else {
    statusMessage.textContent =
      `Created ${successful} files. ${failed} conversion jobs failed.`;
  }
}


/* Upload interactions */
fileInput.addEventListener("change", event => {
  addFiles(event.target.files);
});

uploadArea.addEventListener("click", () => {
  if (!isConverting) fileInput.click();
});

uploadArea.addEventListener("keydown", event => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    if (!isConverting) fileInput.click();
  }
});

uploadArea.addEventListener("dragover", event => {
  event.preventDefault();
  uploadArea.classList.add("drag-over");
});

uploadArea.addEventListener("dragleave", () => {
  uploadArea.classList.remove("drag-over");
});

uploadArea.addEventListener("drop", event => {
  event.preventDefault();
  uploadArea.classList.remove("drag-over");

  if (!isConverting && event.dataTransfer.files.length > 0) {
    addFiles(event.dataTransfer.files);
  }
});

addMoreButton.addEventListener("click", () => {
  if (!isConverting) fileInput.click();
});


/* File list interactions */
fileList.addEventListener("click", event => {
  if (isConverting) return;

  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const fileId = button.dataset.fileId;
  const action = button.dataset.action;

  if (action === "remove") {
    selectedFiles = selectedFiles.filter(item => item.id !== fileId);

    if (selectedFiles.length === 0) {
      globalOutputFormat = null;
    }

    removeResultsForFile(fileId);
    renderFiles();
    statusMessage.textContent = "";
  }

  if (action === "format") {
    openFormatPicker(fileId);
  }

  if (action === "settings") {
    const item = selectedFiles.find(file => file.id === fileId);

    if (item) {
      settingsFileName.textContent =
        `${item.file.name} · Output: ${item.outputFormat || "Not selected"}`;

      settingsModal.hidden = false;
    }
  }
});

clearFilesButton.addEventListener("click", () => {
  if (isConverting) return;

  selectedFiles = [];
  globalOutputFormat = null;
  fileInput.value = "";

  clearGeneratedResults();
  renderFiles();

  statusMessage.textContent = "";
});


/* Format selection */
globalFormatButton.addEventListener("click", () => {
  if (!isConverting) {
    openFormatPicker(null);
  }
});

formatOptions.addEventListener("click", event => {
  const button = event.target.closest("button[data-format]");

  if (!button) return;

  const chosenFormat = button.dataset.format;

  if (isGlobalFormatSelection) {
    globalOutputFormat = chosenFormat;

    selectedFiles.forEach(item => {
      if (isSupportedImage(item)) {
        item.outputFormat = chosenFormat;
      }
    });
  } else {
    if (!currentFileId) return;

    const item = selectedFiles.find(file => file.id === currentFileId);

    if (item) {
      item.outputFormat = chosenFormat;
    }
  }

  closePicker();
  renderFiles();
});

formatSearch.addEventListener("input", renderFormatOptions);

closeFormatPicker.addEventListener("click", closePicker);

formatPicker.addEventListener("click", event => {
  if (event.target === formatPicker) {
    closePicker();
  }
});


/* Settings modal */
closeSettings.addEventListener("click", () => {
  settingsModal.hidden = true;
});

settingsModal.addEventListener("click", event => {
  if (event.target === settingsModal) {
    settingsModal.hidden = true;
  }
});


/* Keyboard controls */
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closePicker();
    settingsModal.hidden = true;
  }
});


/* Conversion button */
convertButton.addEventListener("click", convertAllFiles);
