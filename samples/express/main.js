import path from 'node:path';
import express from 'express';
import govjucks from '../../index.js';

const app = express();
govjucks.configure(path.join(import.meta.dirname, 'views'), {
  autoescape: true,
  express: app,
  watch: true
});

// app
app.use(express.static(import.meta.dirname));

app.use((req, res, next) => {
  res.locals.user = 'hello';
  next();
});

app.get('/', (req, res) => {
  res.render('index.html', {
    username: 'James Long <strong>copyright</strong>'
  });
});

app.get('/about', (req, res) => {
  res.render('about.html');
});

app.listen(4_000, () => {
  console.log('Express server running on http://localhost:4000');
});
