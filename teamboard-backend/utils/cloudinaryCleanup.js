const cloudinary = require("../config/cloudinary");

const resourceTypeFor = (fileType) =>
  fileType === "application/pdf" ? "raw" : "image";

// Deletes attachment files from Cloudinary. Never throws: a Cloudinary failure
// must not block deleting tasks/boards; failures are logged instead.
const destroyAttachments = async (attachments = []) => {
  if (!attachments.length) return;

  const results = await Promise.allSettled(
    attachments.map((a) =>
      cloudinary.uploader.destroy(a.publicId, {
        resource_type: resourceTypeFor(a.fileType)
      })
    )
  );

  results.forEach((result, i) => {
    if (result.status === "rejected") {
      console.error(
        `Cloudinary cleanup failed for ${attachments[i].publicId}:`,
        result.reason && result.reason.message
      );
    }
  });
};

module.exports = { destroyAttachments, resourceTypeFor };
