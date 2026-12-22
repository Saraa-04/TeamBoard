
const ApiError = require("../utils/ApiError");

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf"
];

const validateFileSignature = async (req, res, next) => {
  try {
    if (!req.file) {
      return next();
    }

    // Dynamically import the ESM-only file-type package.
    const { fileTypeFromBuffer } = await import("file-type");

    const detectedType = await fileTypeFromBuffer(req.file.buffer);

    if (!detectedType || !ALLOWED_TYPES.includes(detectedType.mime)) {
      return next(
        new ApiError(
          400,
          "Invalid file content. Only genuine JPG, PNG, WEBP and PDF files are allowed."
        )
      );
    }

    req.file.detectedMimeType = detectedType.mime;

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = validateFileSignature;
