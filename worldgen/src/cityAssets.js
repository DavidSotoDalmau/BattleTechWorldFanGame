/* Pulido 79: modelos GLB de la ciudad anfitriona del juego antiguo (indexcity.html): 6 personas y 6 coches, los mismos del trozo jugable. */
export const CITY_PEOPLE = import.meta.glob('./assets/people/{hiker,ninja,kunoichi,man-in-t-shirt,mechanic,business-woman}.glb', { eager: true, query: '?url', import: 'default' });
export const CITY_CARS = import.meta.glob('./assets/cars/{taxi,police,x5,challenger,mercedes,boxtruck}.glb', { eager: true, query: '?url', import: 'default' });
