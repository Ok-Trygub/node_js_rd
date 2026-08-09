import express from 'express';

const app = express();

app.use((req, res, next) => {
    console.log('A · use');
    next();
});

app.get('/users/:id', (req, res, next) => {
    console.log('B · перший get');
    next(); 
});

app.use((req, res, next) => {
    console.log('C · use після get');
    next();
});

app.listen(3000, () => {
    console.log(`Сервер запущено, успіх`);
});