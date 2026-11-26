const { AppError } = require('./errors');

// Central error handler: known errors become { error, ...details }; anything else is a 500
// whose internals are logged on the server and never sent to the client.
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message, ...err.details });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The upload is too large.' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON.' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Something went wrong. Please try again.' });
}

function notFoundHandler(req, res) {
  res.status(404).json({ error: 'Not found.' });
}

module.exports = { errorHandler, notFoundHandler };
