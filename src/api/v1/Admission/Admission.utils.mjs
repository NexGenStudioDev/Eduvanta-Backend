import Admission from './Admission.model.mjs';
import path from 'path';
import fs from 'fs';

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    '\u0027': '&#39;',
  })[character]);

class Admission_Utils {
  FIND_NUMBER_OF_ADMISSION = async () => {
    try {
      return await Admission.countDocuments({ isAdmitted: true });
    } catch (error) {
      throw new Error(error.message);
    }
  };

  FIND_TOTAL_APPLICATIONS = async () => {
    try {
      return await Admission.countDocuments({});
    } catch (error) {
      throw new Error(error.message);
    }
  };

  /*
    @param {Object} data - The data to be used in the email template.
     @returns {Promise<string>} - The formatted email template with the provided data.
  */

  Admission_Template = async ({
    name,
    courseName,
    semester,
    admissionDate,
    studentId,
  }) => {
    if (!name || !courseName || !semester || !admissionDate || !studentId) {
      throw new Error('Missing required fields for email template');
    }

    let AdmissionTemplate = null;

    let FilePath = path.join(
      path.resolve(),
      'src',
      'template',
      'email',
      'AdmissionTemplate.html'
    );

    AdmissionTemplate = fs.readFileSync(FilePath, 'utf8');

    const values = {
      year: new Date().getFullYear(),
      studentName: name,
      courseName,
      semester,
      admissionDate: new Date(admissionDate).toLocaleDateString('en-IN', {
        dateStyle: 'medium',
      }),
      studentId,
    };
    for (const [key, value] of Object.entries(values)) {
      AdmissionTemplate = AdmissionTemplate.replace(
        new RegExp(`{{${key}}}`, 'g'),
        escapeHtml(value)
      );
    }

    return AdmissionTemplate;
  };
}

export default new Admission_Utils();
