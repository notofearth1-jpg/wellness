import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { createFavorites, getFavoriteByUser } from '../services/favorites.service';

export const CeateFavorites: RequestHandler = (req, res) => {
  callServiceMethod(req, res, createFavorites(req), 'createFavorites');
};

export const GetFavoriteByUser: RequestHandler = (req, res) => {
  callServiceMethod(req, res, getFavoriteByUser(req), 'getFavoriteByUser');
};
