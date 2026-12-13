import axios from 'axios';

const USERS_URL = 'https://jsonplaceholder.typicode.com/users';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

async function findHottestUser() {
  try {
    const usersResponse = await fetch(USERS_URL);
    const users = await usersResponse.json();

    const weatherRequests = users.map(async (user) => {
      const { lat, lng } = user.address.geo;

      const weatherResponse = await axios.get(WEATHER_URL, {
        params: {
          latitude: lat,
          longitude: lng,
          current_weather: true,
        },
      });

      return {
        name: user.name,
        phone: user.phone,
        temperature: weatherResponse.data.current_weather.temperature,
      };
    });

    const usersWithWeather = await Promise.all(weatherRequests);

    
    const hottestUser = usersWithWeather.reduce((maxUser, currentUser) =>
      currentUser.temperature > maxUser.temperature ? currentUser : maxUser
    );

    console.log(`Имя: ${hottestUser.name}`);
    console.log(`Телефон: ${hottestUser.phone}`);
    console.log(`Температура: ${hottestUser.temperature} °C`);
  } catch (error) {
    console.error('Ошибка при выполнении запроса:', error.message);
  }
}

findHottestUser();