import { jest, describe, it, expect, beforeEach } from '@jest/globals';

const mockContactCount = jest.fn();
const mockAdmissionCount = jest.fn();
const mockTotalApplications = jest.fn();
const mockCourseCount = jest.fn();
const mockImageCount = jest.fn();
const mockAlbumCount = jest.fn();
const mockFeePaid = jest.fn();

jest.unstable_mockModule('../../Contact/Contact.utils.mjs', () => ({
  default: { FIND_NUMBER_OF_CONTACT: mockContactCount },
}));
jest.unstable_mockModule('../../Admission/Admission.utils.mjs', () => ({
  default: {
    FIND_NUMBER_OF_ADMISSION: mockAdmissionCount,
    FIND_TOTAL_APPLICATIONS: mockTotalApplications,
  },
}));
jest.unstable_mockModule('../../Course/course.utils.mjs', () => ({
  default: { TOTAL_NUMBER_OF_COURSES: mockCourseCount },
}));
jest.unstable_mockModule('../../Image/Image.utils.mjs', () => ({
  default: { NUMBER_OF_IMAGE: mockImageCount },
}));
jest.unstable_mockModule('../../Album/Album.utils.mjs', () => ({
  default: { NUMBER_OF_ALBUM: mockAlbumCount },
}));
jest.unstable_mockModule('../../Fee/fee.utils.mjs', () => ({
  default: { TOTAL_FEE_PAID: mockFeePaid },
}));

const { default: DashboardService } = await import('../Dashboard.service.mjs');

describe('DashboardService.getSummaryStats', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns exact numeric counts when all utilities succeed', async () => {
    mockContactCount.mockResolvedValue(4);
    mockAdmissionCount.mockResolvedValue(1);
    mockTotalApplications.mockResolvedValue(2);
    mockCourseCount.mockResolvedValue(5);
    mockImageCount.mockResolvedValue(12);
    mockAlbumCount.mockResolvedValue(3);
    mockFeePaid.mockResolvedValue(25000);

    const stats = await DashboardService.getSummaryStats();

    expect(stats).toEqual({
      contactCount: 4,
      admissionCount: 1,
      totalApplications: 2,
      courseCount: 5,
      imageCount: 12,
      albumCount: 3,
      earnings: 25000,
    });
  });

  it('returns 0 fallback for failed or null counters', async () => {
    mockContactCount.mockRejectedValue(new Error('DB error'));
    mockAdmissionCount.mockResolvedValue(0);
    mockTotalApplications.mockResolvedValue(null);
    mockCourseCount.mockResolvedValue(undefined);
    mockImageCount.mockResolvedValue(-1);
    mockAlbumCount.mockResolvedValue('not-a-number');
    mockFeePaid.mockRejectedValue(new Error('Fee error'));

    const stats = await DashboardService.getSummaryStats();

    expect(stats).toEqual({
      contactCount: 0,
      admissionCount: 0,
      totalApplications: 0,
      courseCount: 0,
      imageCount: 0,
      albumCount: 0,
      earnings: 0,
    });
  });
});
