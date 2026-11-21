import { Router } from 'express';
import SocialMediaController from './SocialMedia.controller.mjs';
import AuthMiddleware from '../../../middleware/Auth.middleware.mjs';

const router = Router();

router.get('/v1/social/link', SocialMediaController.getLinks);
router.put('/v1/social/link', AuthMiddleware.Admin, SocialMediaController.updateLinks);
router.get('/link', SocialMediaController.getLinks);

export { router as SocialMediaRouter };
