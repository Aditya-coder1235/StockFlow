/**
 * Wraps async controllers so we do not need try/catch in every function.
 * Any rejected promise is passed to Express's error handler.
 */
const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

export default asyncHandler;
