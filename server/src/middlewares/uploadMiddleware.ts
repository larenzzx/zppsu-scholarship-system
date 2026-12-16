import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Ensure uploads directory exists
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const isProduction = process.env.NODE_ENV === 'production';

// Configure storage
const storage = isProduction 
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: function (req, file, cb) {
        cb(null, uploadDir);
      },
      filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
      }
    });

// The document inputs of the application form (client/src/features/application/steps); any other file field is refused
export const APPLICATION_FILE_FIELDS = [
  'uploadGrades', 'uploadRecommendation', 'uploadGwaProof', 'uploadPwdId', 'uploadMedicalCert', 'uploadSoloParentId',
  'uploadNcipCct', 'uploadNcipConfirmation', 'uploadTribalChieftainCert', 'uploadAthleteCert', 'uploadAthleteAwards',
  'uploadIndigentCert', 'uploadSocialCaseStudy', 'uploadCertOfIndigency', 'uploadIdPhoto',
] as const;

// Declared type -> allowed extensions. The file's real content is checked too (applicationSubmission.ts).
export const ALLOWED_UPLOAD_TYPES: Record<string, readonly string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'application/pdf': ['.pdf'],
};
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** A refused upload; the route answers 400 with this message. */
export class UploadRejectedError extends Error {}

const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  if (!(APPLICATION_FILE_FIELDS as readonly string[]).includes(file.fieldname)) {
    return cb(new UploadRejectedError(`Unexpected file field "${file.fieldname}".`));
  }
  const extension = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_UPLOAD_TYPES[file.mimetype]?.includes(extension)) {
    return cb(new UploadRejectedError(`"${file.originalname}" is not allowed. Upload JPG, PNG or PDF files only.`));
  }
  // The 1x1 photo is printed on the form, so it must be an image
  if (file.fieldname === 'uploadIdPhoto' && file.mimetype === 'application/pdf') {
    return cb(new UploadRejectedError('The 1x1 photo must be a JPG or PNG image.'));
  }
  cb(null, true);
};

// Create the multer instance
export const upload = multer({
  storage: storage,
  fileFilter,
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: APPLICATION_FILE_FIELDS.length,
    fieldSize: 10 * 1024 * 1024 // 10MB limit per field (for the base64 signature)
  }
});
