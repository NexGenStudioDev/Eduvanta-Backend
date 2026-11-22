import Testimonial from './Testimonial.model.mjs';

class Testimonial_Utils {
  FIND_TestimonialByEmail = async (email) => {
    try {
      let testimonial = await Testimonial.findOne({ email: email });

      return testimonial;
    } catch (error) {
      throw new Error(`Error finding testimonial: ${error.message}`);
    }
  };

  FIND_ALL_Testimonials = async () => {
    try {
      // Public stories do not need the submitter's private email address.
      let testimonials = await Testimonial.find().select('-email');

      return testimonials;
    } catch (error) {
      throw new Error(`Error finding testimonials: ${error.message}`);
    }
  };
}

export default new Testimonial_Utils();
