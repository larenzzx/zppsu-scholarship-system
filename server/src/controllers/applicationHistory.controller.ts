import { Request, Response } from 'express';
import { getApplicantHistory } from '../services/applicantHistory';

export const getApplicationHistory = async (req: Request, res: Response) => {
  try {
    const history = await getApplicantHistory(String(req.params.id));
    if (!history) return res.status(404).json({ success: false, message: 'Application not found' });
    res.json({ success: true, ...history });
  } catch (error) {
    console.error('Applicant history error:', error);
    res.status(500).json({ success: false, message: 'Failed to load applicant history' });
  }
};
