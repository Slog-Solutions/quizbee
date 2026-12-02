import { Standard } from '../models/Standard.js';

export const standardRepo = {
  async findAll(filter = {}) {
    return Standard.find(filter, '-__v').sort({ framework: 1, code: 1 }).lean();
  },
};
