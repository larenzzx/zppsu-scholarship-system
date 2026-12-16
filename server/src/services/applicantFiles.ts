/**
 * Applicant documents and signatures are never public (RA 10173): admins fetch them through
 * GET /api/files/:ref/:name, and the applicant's own printout gets the signature and 1x1 photo embedded.
 * Files live on local disk (uploads/<ref>/<name>) or, in production, in a private Supabase bucket.
 */
import fs from 'fs';
import path from 'path';
import { bucketName, supabase } from '../utils/supabaseStorage';

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
const REF = /^APP-\d{4}-\d{4,6}$/;
const NAME = /^[A-Za-z0-9_-]+\.(pdf|png|jpe?g)$/i;
export const SIGNED_URL_SECONDS = 60;

/** Only names the submit route creates (<ref>/<ref>_<field>.<ext>) pass, so ../ and other folders can't. */
export const isSafeFileRef = (ref: string, name: string) => REF.test(ref) && NAME.test(name) && name.startsWith(`${ref}_`);

/** A stored value (local path, storage key or an older public URL) -> its reference and file name. */
export const fileRefOf = (stored: unknown): { ref: string; name: string } | null => {
  if (typeof stored !== 'string') return null;
  const [ref, name] = (stored.replace(/\\/g, '/').split('?')[0] ?? '').split('/').slice(-2);
  return ref && name && isSafeFileRef(ref, name) ? { ref, name } : null;
};

export const localFilePath = (ref: string, name: string): string | null => {
  const full = path.resolve(UPLOAD_DIR, ref, name);
  return full.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(full) ? full : null;
};

/** A link to the private bucket that stops working after SIGNED_URL_SECONDS; null when Supabase is off or the file is missing. */
export const signedFileUrl = async (ref: string, name: string): Promise<string | null> => {
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from(bucketName).createSignedUrl(`${ref}/${name}`, SIGNED_URL_SECONDS);
  return error || !data ? null : data.signedUrl;
};

const readFile = async (ref: string, name: string): Promise<Buffer | null> => {
  const local = localFilePath(ref, name);
  if (local) return fs.promises.readFile(local);
  if (!supabase) return null;
  const { data } = await supabase.storage.from(bucketName).download(`${ref}/${name}`);
  return data ? Buffer.from(await data.arrayBuffer()) : null;
};

const IMAGE_TYPES: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };

const asDataUrl = async (stored: unknown): Promise<string | null> => {
  const file = fileRefOf(stored);
  const type = file ? IMAGE_TYPES[path.extname(file.name).toLowerCase()] : undefined;
  const bytes = file && type ? await readFile(file.ref, file.name).catch(() => null) : null;
  return bytes ? `data:${type};base64,${bytes.toString('base64')}` : null;
};

/** The applicant's own copy (after submitting, or after the birthdate check) is not logged in, so its printed images travel inside it. */
export const withInlineImages = async <T extends { personalInfo: unknown }>(application: T): Promise<T> => {
  const info = (application.personalInfo ?? {}) as Record<string, unknown>;
  const [uploadDigitalSignature, uploadIdPhoto] = await Promise.all([asDataUrl(info.uploadDigitalSignature), asDataUrl(info.uploadIdPhoto)]);
  return { ...application, personalInfo: { ...info, uploadDigitalSignature, uploadIdPhoto } };
};
