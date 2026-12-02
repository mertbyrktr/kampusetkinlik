import { json, Router } from 'express';
import { createEvent, deleteEvent, getEventById, getEvents, getUpcomingEvents, updateEvent } from '../controllers/event-controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const parseBody = json();
router.get('/', getEvents);
router.get('/upcoming', getUpcomingEvents);
router.get('/:id', getEventById);
router.post('/', requireAuth, parseBody, createEvent);
router.patch('/:id', requireAuth, parseBody, updateEvent);
router.delete('/:id', requireAuth, deleteEvent);
export default router;
