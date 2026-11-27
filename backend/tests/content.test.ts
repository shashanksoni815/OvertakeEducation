import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/index';

describe('Public Content & Auth API', () => {
  beforeAll(async () => {
    // Ensure DB connection is established
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/overtake_education');
    }
  });

  afterAll(async () => {
    // Keep connection or close as needed
  });

  it('GET /api/health should return ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
  });

  it('GET /api/content/boards should return published boards', async () => {
    const res = await request(app).get('/api/content/boards');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
    const cbse = res.body.data.find((b: any) => b.slug === 'cbse');
    expect(cbse).toBeDefined();
    expect(cbse.shortName).toBe('CBSE');
  });

  it('GET /api/content/classes should return classes 6 to 12', async () => {
    const res = await request(app).get('/api/content/classes');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body.data.length).toBe(7); // classes 6, 7, 8, 9, 10, 11, 12
  });

  it('GET /api/content/classes/class-10 should return class detail with subjects', async () => {
    const res = await request(app).get('/api/content/classes/class-10');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('class');
    expect(res.body.data.class.slug).toBe('class-10');
    expect(res.body.data).toHaveProperty('subjects');
    expect(Array.isArray(res.body.data.subjects)).toBe(true);
    expect(res.body.data.subjects.length).toBeGreaterThan(0);
  });

  it('GET /api/content/classes/class-10/subjects/maths should return subject with chapters', async () => {
    const res = await request(app).get('/api/content/classes/class-10/subjects/maths');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('subject');
    expect(res.body.data.subject.slug).toBe('maths');
    expect(res.body.data).toHaveProperty('chapters');
    expect(Array.isArray(res.body.data.chapters)).toBe(true);
    const ch1 = res.body.data.chapters.find((c: any) => c.slug === 'chapter-1-real-numbers');
    expect(ch1).toBeDefined();
    expect(ch1.exercisesCount).toBeGreaterThanOrEqual(1);
  });

  it('GET /api/content/classes/class-10/subjects/maths/chapters/chapter-1-real-numbers should return chapter detail', async () => {
    const res = await request(app).get('/api/content/classes/class-10/subjects/maths/chapters/chapter-1-real-numbers');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('chapter');
    expect(res.body.data.chapter.slug).toBe('chapter-1-real-numbers');
    expect(res.body.data).toHaveProperty('exercises');
    expect(res.body.data.exercises.length).toBeGreaterThanOrEqual(2); // Ex 1.1 and 1.2
  });

  it('GET /api/content/classes/class-10/subjects/maths/chapters/chapter-1-real-numbers/exercises/exercise-1-1 should return solutions', async () => {
    const res = await request(app).get('/api/content/classes/class-10/subjects/maths/chapters/chapter-1-real-numbers/exercises/exercise-1-1');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('exercise');
    expect(res.body.data.exercise.slug).toBe('exercise-1-1');
    expect(res.body.data).toHaveProperty('solutions');
    expect(res.body.data.solutions.length).toBeGreaterThanOrEqual(1);
    const sol = res.body.data.solutions[0];
    expect(sol).toHaveProperty('solutionBlocks');
    expect(sol.solutionBlocks.length).toBeGreaterThan(0);
  });

  it('GET /api/content/classes/unknown-class should return 404', async () => {
    const res = await request(app).get('/api/content/classes/unknown-class-999');
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error', 'Class not found');
  });

  it('GET /api/content/popular should return popular chapters', async () => {
    const res = await request(app).get('/api/content/popular');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('GET /api/content/search should find matching chapters', async () => {
    const res = await request(app).get('/api/content/search?q=real');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body.data).toHaveProperty('chapters');
    expect(res.body.data.chapters.some((c: any) => c.slug === 'chapter-1-real-numbers')).toBe(true);
  });
});
