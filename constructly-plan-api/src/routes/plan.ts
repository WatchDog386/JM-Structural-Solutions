// constructly-plan-api/src/routes/plan.ts
import express from 'express';
import multer from 'multer';
import { parsePlanFile } from '../services/parser';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const validMimeTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png'
    ];
    if (!validMimeTypes.includes(file.mimetype)) {
      return cb(new Error(`Unsupported file type: ${file.mimetype}`));
    }
    cb(null, true);
  }
});

const handleMulterError = (error: any, req: any, res: any, next: any) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        error: 'File is too large. Maximum size is 50MB.'
      });
    }
    return res.status(400).json({
      success: false,
      error: `Upload error: ${error.message}`
    });
  }
  next(error);
};

router.get('/test', (req, res) => {
  res.json({ message: 'Plan API is working!', status: 'ok' });
});

router.post('/upload', upload.single('file'), handleMulterError, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded.'
      });
    }

    const { buffer, originalname } = req.file;
    console.log('📥 File upload received:', { filename: originalname });

    const result = await parsePlanFile(req.file);

    if (!result.success) {
      console.error('❌ Parsing failed:', result.error);
      return res.status(400).json({
        success: false,
        error: result.error || 'Failed to parse file'
      });
    }

    console.log('✅ Parsing completed', {
      floors: result.floors,
      totalArea: result.totalArea
    });

    return res.status(200).json({
      success: true,
      ...result,
      metadata: {
        filename: originalname,
        fileType: originalname.slice(originalname.lastIndexOf('.')),
        uploadedAt: new Date().toISOString()
      }
    });

  } catch (err: any) {
    console.error('🚨 [plan.ts] Failed to process /upload:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Failed to parse plan file',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

export default router;