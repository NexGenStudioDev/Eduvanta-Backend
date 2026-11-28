import AdmissionUtils from '../Admission/Admission.utils.mjs';
import AlbumUtils from '../Album/Album.utils.mjs';
import ContactUtils from '../Contact/Contact.utils.mjs';
import courseUtils from '../Course/course.utils.mjs';
import feeUtils from '../Fee/fee.utils.mjs';
import ImageUtils from '../Image/Image.utils.mjs';

const toSafeCount = (result) => {
  if (result.status !== 'fulfilled') return 0;
  const n = Number(result.value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

class Dashboard_Service {
  /**
   * Fetches aggregated institutional dashboard counters with safe 0 fallbacks.
   */
  async getSummaryStats() {
    const [
      contactRes,
      admissionRes,
      applicationsRes,
      coursesRes,
      imageRes,
      albumRes,
      earningsRes,
    ] = await Promise.allSettled([
      ContactUtils.FIND_NUMBER_OF_CONTACT(),
      AdmissionUtils.FIND_NUMBER_OF_ADMISSION(),
      AdmissionUtils.FIND_TOTAL_APPLICATIONS(),
      courseUtils.TOTAL_NUMBER_OF_COURSES(),
      ImageUtils.NUMBER_OF_IMAGE(),
      AlbumUtils.NUMBER_OF_ALBUM(),
      feeUtils.TOTAL_FEE_PAID(),
    ]);

    return {
      contactCount: toSafeCount(contactRes),
      admissionCount: toSafeCount(admissionRes),
      totalApplications: toSafeCount(applicationsRes),
      courseCount: toSafeCount(coursesRes),
      imageCount: toSafeCount(imageRes),
      albumCount: toSafeCount(albumRes),
      earnings: toSafeCount(earningsRes),
    };
  }
}

export default new Dashboard_Service();
