import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import envConstant from '../constant/env.constant.mjs';
dotenv.config();

export let createTransport = () => {
  try {
    if (!envConstant.GMAIL_User || !envConstant.GMAIL_Password) {
      return {
        sendMail: async () => {
          throw new Error('Email delivery is not configured on this server.');
        },
      };
    }

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: envConstant.GMAIL_User,
        pass: envConstant.GMAIL_Password,
      },
    });

    return transporter;
  } catch (error) {
    console.error('[Mailer] Error creating transporter:', error.message);
    return {
      sendMail: async () => {
        throw new Error('Email delivery is currently unavailable.');
      },
    };
  }
};
