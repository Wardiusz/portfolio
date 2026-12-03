export const WIDTH = 20;
export const HEIGHT = 10;
export const DIRECTIONS = {
  up:[0,-1], 
  down:[0,1], 
  left:[-1,0], 
  right:[1,0]
};

const same = (a,b) => a[0] === b[0] && a[1] === b[1];
export function spawnFood(snake, random = Math.random()) {
  const free = [];
  for(let y = 0; y < HEIGHT; y++) 
    for (let x = 0; x < WIDTH; x++) {
    if (!snake.some(part => same(part,[x,y]))) 
      free.push([x,y]);
  }
  return free.length ? free[Math.min(free.length-1, Math.floor(random * free.length))] : null;
}

export function createGame(random = Math.random()) {
  const snake = [[5,5],[4,5],[3,5]];
  return {snake, food:spawnFood(snake,random), direction:'right', queued:null, score:0, status:'ready'};
}

export function turn(game, direction) {
  if (!Object.hasOwn(DIRECTIONS,direction) || game.status!=='running' || game.queued) 
    return game;

  const a = DIRECTIONS[game.direction], b=DIRECTIONS[direction];

  if (a[0]+b[0] === 0 && a[1]+b[1] === 0 || game.direction === direction) 
    return game;

  return {...game,queued:direction};
}

export function tick(game, random = Math.random()) {
    if (game.status !== 'running') 
      return game;

    const direction = game.queued || game.direction;
    const [dx, dy] = DIRECTIONS[direction];

    const head = [
        (game.snake[0][0] + dx + WIDTH) % WIDTH,
        (game.snake[0][1] + dy + HEIGHT) % HEIGHT
    ];

    const eat = game.food && same(head, game.food);
    const body = eat ? game.snake : game.snake.slice(0, -1);

    if (body.some(part => same(part, head)))
        return {...game, status: 'lost', queued: null};

    const snake = [head, ...body];
    const food = eat ? spawnFood(snake, random) : game.food;

    return {
        ...game,
        snake,
        food,
        direction,
        queued: null,
        score: game.score + (eat ? 10 : 0),
        status: food ? 'running' : 'won'
    };
}

export function toggleGame(game, random = Math.random()) {
  if (game.status === 'running') 
    return {...game,status:'paused'};

  if (game.status === 'lost' || game.status==='won') 
    return {...createGame(random),status:'running'};

  return {...game,status:'running'};
}
