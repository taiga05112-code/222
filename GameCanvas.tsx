import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Ball, Brick, Vector, GameConfig, Item } from '../types';
import { RefreshCw, ArrowLeft } from 'lucide-react';

interface GameCanvasProps {
  ballImageSrc: string;
  onExit: () => void;
}

// Configuration constants
const CONFIG: GameConfig = {
  ballRadius: 8, // Will scale based on screen width
  brickHeight: 30,
  brickGutter: 2,
  cols: 7, // Classic 7 columns
  speed: 12, // Ball speed
};

const GameCanvas: React.FC<GameCanvasProps> = ({ ballImageSrc, onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  
  // Game State Refs (Use refs for game loop performance to avoid re-renders)
  const ballsRef = useRef<Ball[]>([]);
  const bricksRef = useRef<Brick[]>([]);
  const itemsRef = useRef<Item[]>([]);
  const particlesRef = useRef<any[]>([]); // For explosions
  
  // Game Status
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [ballCount, setBallCount] = useState(1);
  const [isAiming, setIsAiming] = useState(false);
  const [isShooting, setIsShooting] = useState(false);
  
  // Physics State
  const launcherPos = useRef<Vector>({ x: 0, y: 0 }); // Where balls launch from
  const nextLauncherX = useRef<number | null>(null); // Where the first ball landed
  const aimVector = useRef<Vector>({ x: 0, y: -1 });
  const dimensions = useRef({ width: 0, height: 0 });
  const ballImgRef = useRef<HTMLCanvasElement | null>(null);

  // Initialize custom ball sprite
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "Anonymous"; // Allow loading external images
    img.src = ballImageSrc;
    img.onload = () => {
      // Create offscreen canvas for the circular cropped image
      const size = CONFIG.ballRadius * 4; // High res for scaling
      const osCanvas = document.createElement('canvas');
      osCanvas.width = size;
      osCanvas.height = size;
      const ctx = osCanvas.getContext('2d');
      if (ctx) {
        ctx.beginPath();
        ctx.arc(size/2, size/2, size/2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, 0, 0, size, size);
        ballImgRef.current = osCanvas;
      }
    };
  }, [ballImageSrc]);

  // Level Generation
  const generateLevel = (currentLevel: number, width: number, height: number) => {
    const cols = CONFIG.cols;
    const brickWidth = (width - (cols + 1) * CONFIG.brickGutter) / cols;
    const newBricks: Brick[] = [];
    const newItems: Item[] = [];

    // Shift existing bricks down
    bricksRef.current.forEach(b => {
      b.row++;
      b.y += CONFIG.brickHeight + CONFIG.brickGutter;
    });
    
    // Check Game Over
    const deathLine = height - 100;
    if (bricksRef.current.some(b => b.y + b.height > deathLine)) {
      setGameOver(true);
      return;
    }

    // Shift items down
    itemsRef.current.forEach(i => {
      i.y += CONFIG.brickHeight + CONFIG.brickGutter;
      // Remove items that are too low? Or let them stay until collected? 
      // Usually in these games, items stay until collected or hit bottom.
      if (i.y > deathLine) {
        // Remove item if it hits floor?
        // Let's keep them, assuming they collect automatically if passed over (not implemented here)
        // or just let them disappear.
      }
    });

    // Create Spiral Pattern (Level 1 only) or Random (Level > 1)
    if (currentLevel === 1) {
        // Spiral-like pattern as requested in image 1
        // Simplified procedural generation or hardcoded for the "look"
        const center = Math.floor(cols / 2);
        for (let r = 0; r < 7; r++) {
            for (let c = 0; c < cols; c++) {
               // Create a ring pattern
               if (r === 0 || r === 6 || c === 0 || c === cols - 1) {
                   // Outer ring
                    newBricks.push(createBrick(c, r, brickWidth, currentLevel));
               } else if (r === 2 || r === 4 || c === 2 || c === cols - 3) {
                   // Inner ring
                    if (c >= 2 && c <= cols -3 && r >= 2 && r <= 4) {
                        // Skip center hole for key/start
                         if (!(r === 3 && c === 3)) {
                            newBricks.push(createBrick(c, r, brickWidth, currentLevel));
                         }
                    }
               }
            }
        }
    } else {
        // Random row generation
        for (let c = 0; c < cols; c++) {
            const isItem = Math.random() < 0.1;
            const isBrick = Math.random() < 0.5;
            
            if (isItem) {
                newItems.push({
                    id: Math.random(),
                    x: CONFIG.brickGutter + c * (brickWidth + CONFIG.brickGutter) + brickWidth / 2,
                    y: CONFIG.brickGutter + CONFIG.brickHeight / 2, // Start at row 0 visual
                    radius: 8,
                    type: 'ADD_BALL'
                });
            } else if (isBrick) {
                newBricks.push(createBrick(c, 0, brickWidth, currentLevel));
            }
        }
    }

    bricksRef.current = [...newBricks, ...bricksRef.current];
    itemsRef.current = [...newItems, ...itemsRef.current];
  };

  const createBrick = (col: number, row: number, width: number, level: number): Brick => {
    return {
      id: Math.random(),
      col,
      row,
      x: CONFIG.brickGutter + col * (width + CONFIG.brickGutter),
      y: CONFIG.brickGutter + row * (CONFIG.brickHeight + CONFIG.brickGutter) + 50, // +50 top padding
      width,
      height: CONFIG.brickHeight,
      health: level, // Health equals level number
      color: `hsl(${120 + (level * 5) % 60}, 100%, 50%)` // Green variations
    };
  };

  // Init Game
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    
    // Resize handler
    const handleResize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
        dimensions.current = { width: canvas.width, height: canvas.height };
        
        // Initial launcher pos
        if (launcherPos.current.x === 0) {
            launcherPos.current = { x: canvas.width / 2, y: canvas.height - 20 };
        } else {
            launcherPos.current.y = canvas.height - 20; // Ensure it stays at bottom
        }
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    // Start Level 1
    generateLevel(1, dimensions.current.width, dimensions.current.height);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Main Game Loop
  const update = useCallback(() => {
    if (!canvasRef.current || gameOver) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, width, height);

    // Update Balls
    let activeBallsCount = 0;

    ballsRef.current.forEach(ball => {
      if (!ball.active) return;

      if (ball.delay > 0) {
        ball.delay--;
        activeBallsCount++;
        // Draw waiting ball at launcher
        if (ball.delay === 0) {
            ball.position = { ...launcherPos.current };
        }
        return;
      }

      // Move
      ball.position.x += ball.velocity.x;
      ball.position.y += ball.velocity.y;
      activeBallsCount++;

      // Wall Collisions
      if (ball.position.x < CONFIG.ballRadius || ball.position.x > width - CONFIG.ballRadius) {
        ball.velocity.x *= -1;
        // Clamp
        ball.position.x = Math.max(CONFIG.ballRadius, Math.min(ball.position.x, width - CONFIG.ballRadius));
      }
      if (ball.position.y < CONFIG.ballRadius) {
        ball.velocity.y *= -1;
        ball.position.y = CONFIG.ballRadius;
      }

      // Floor Collision (Ball finishes turn)
      if (ball.position.y > height - CONFIG.ballRadius) {
        ball.active = false;
        ball.velocity = { x: 0, y: 0 };
        
        // First ball to hit sets the new position
        if (nextLauncherX.current === null) {
          nextLauncherX.current = ball.position.x;
        }
      }

      // Brick Collisions
      let hit = false;
      for (let i = bricksRef.current.length - 1; i >= 0; i--) {
        const brick = bricksRef.current[i];
        
        // Simple AABB vs Circle check approx
        // Find closest point on rect to circle center
        const closestX = Math.max(brick.x, Math.min(ball.position.x, brick.x + brick.width));
        const closestY = Math.max(brick.y, Math.min(ball.position.y, brick.y + brick.height));
        
        const dx = ball.position.x - closestX;
        const dy = ball.position.y - closestY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < CONFIG.ballRadius) {
          // Collision!
          hit = true;
          brick.health--;
          setScore(s => s + 1);

          // Resolve Physics
          // Determine which side was hit
          const overlapX = (CONFIG.ballRadius + brick.width/2) - Math.abs(ball.position.x - (brick.x + brick.width/2));
          const overlapY = (CONFIG.ballRadius + brick.height/2) - Math.abs(ball.position.y - (brick.y + brick.height/2));

          // If overlapX is smaller, it's a side hit. If overlapY is smaller, it's a top/bottom hit.
          // Note: This logic can be tricky with corners, checking abs(dx) vs abs(dy) helps too.
          
          if (Math.abs(dx) > Math.abs(dy)) {
             ball.velocity.x *= -1;
          } else {
             ball.velocity.y *= -1;
          }
          
          // Spawn particles
          if (brick.health <= 0) {
             // Brick destroyed
          }
          break; // Only hit one brick per frame usually sufficient for simple physics
        }
      }
      
      // Item Collisions
      for (let i = itemsRef.current.length - 1; i >= 0; i--) {
          const item = itemsRef.current[i];
          const dx = ball.position.x - item.x;
          const dy = ball.position.y - item.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < CONFIG.ballRadius + item.radius) {
              // Collected
              itemsRef.current.splice(i, 1);
              setBallCount(c => c + 1);
          }
      }
    });

    // Filter dead bricks
    bricksRef.current = bricksRef.current.filter(b => b.health > 0);

    // Check Turn End
    if (isShooting && activeBallsCount === 0) {
      endTurn();
    }

    // DRAWING ----------------------

    // Draw Bricks
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    bricksRef.current.forEach(brick => {
      ctx.fillStyle = brick.color;
      // Draw brick shape with some padding/inset for visual appeal
      ctx.fillRect(brick.x + 1, brick.y + 1, brick.width - 2, brick.height - 2);
      
      // Draw inner pattern (grid-like texture from Image 1)
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(brick.x + 4, brick.y + 4, brick.width - 8, brick.height - 8);

      // Draw Health
      ctx.fillStyle = '#fff';
      ctx.fillText(brick.health.toString(), brick.x + brick.width / 2, brick.y + brick.height / 2);
    });
    
    // Draw Items
    itemsRef.current.forEach(item => {
        ctx.beginPath();
        ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#F59E0B'; // Amber-500
        ctx.fill();
        ctx.beginPath();
        ctx.arc(item.x, item.y, item.radius + 2, 0, Math.PI * 2);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
        
        // Plus symbol
        ctx.fillStyle = '#fff';
        ctx.fillText('+', item.x, item.y + 1);
    });

    // Draw Balls
    ballsRef.current.forEach(ball => {
      // If delay > 0, we generally don't draw it unless it's waiting at launcher. 
      // But we handled delay logic above. If active and delay=0, draw.
      if (ball.active && ball.delay === 0) {
        if (ballImgRef.current) {
          ctx.drawImage(
            ballImgRef.current, 
            ball.position.x - CONFIG.ballRadius, 
            ball.position.y - CONFIG.ballRadius, 
            CONFIG.ballRadius * 2, 
            CONFIG.ballRadius * 2
          );
        } else {
          ctx.beginPath();
          ctx.arc(ball.position.x, ball.position.y, CONFIG.ballRadius, 0, Math.PI * 2);
          ctx.fillStyle = '#fff';
          ctx.fill();
        }
      }
    });

    // Draw Launcher (Static balls waiting)
    if (!isShooting && !gameOver) {
       const lx = launcherPos.current.x;
       const ly = launcherPos.current.y;
       
       // Draw text showing count
       ctx.fillStyle = '#fff';
       ctx.fillText(`x${ballCount}`, lx, ly + 25);

       if (ballImgRef.current) {
         ctx.drawImage(ballImgRef.current, lx - CONFIG.ballRadius, ly - CONFIG.ballRadius, CONFIG.ballRadius * 2, CONFIG.ballRadius * 2);
       } else {
         ctx.beginPath();
         ctx.arc(lx, ly, CONFIG.ballRadius, 0, Math.PI * 2);
         ctx.fillStyle = '#fff';
         ctx.fill();
       }

       // Draw Aim Line
       if (isAiming) {
         ctx.beginPath();
         ctx.moveTo(lx, ly);
         ctx.lineTo(lx + aimVector.current.x * 500, ly + aimVector.current.y * 500); // Long line
         ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
         ctx.setLineDash([5, 5]);
         ctx.stroke();
         ctx.setLineDash([]);
       }
    }

    requestRef.current = requestAnimationFrame(update);
  }, [isShooting, gameOver, ballCount, isAiming]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [update]);


  // Game Control Logic
  const endTurn = () => {
    setIsShooting(false);
    
    // Move launcher to new spot
    if (nextLauncherX.current !== null) {
      launcherPos.current.x = nextLauncherX.current;
      nextLauncherX.current = null;
    }

    // Reset Balls array
    ballsRef.current = [];

    // Next Level
    const nextLevel = level + 1;
    setLevel(nextLevel);
    generateLevel(nextLevel, dimensions.current.width, dimensions.current.height);
  };

  const startShooting = () => {
    if (isShooting || gameOver) return;
    
    setIsShooting(true);
    
    // Normalize aim
    const len = Math.sqrt(aimVector.current.x ** 2 + aimVector.current.y ** 2);
    const normalized = { 
        x: (aimVector.current.x / len) * CONFIG.speed, 
        y: (aimVector.current.y / len) * CONFIG.speed 
    };

    // Instantiate balls
    const newBalls: Ball[] = [];
    for (let i = 0; i < ballCount; i++) {
        newBalls.push({
            id: i,
            position: { ...launcherPos.current },
            velocity: { ...normalized },
            active: true,
            delay: i * 5 // 5 frames gap between shots
        });
    }
    ballsRef.current = newBalls;
  };

  // Input Handling
  const handleStartInteraction = (cx: number, cy: number) => {
    if (isShooting || gameOver) return;
    setIsAiming(true);
    handleMoveInteraction(cx, cy);
  };

  const handleMoveInteraction = (cx: number, cy: number) => {
    if (!isAiming || isShooting) return;
    
    // Aim is opposite to drag usually, or direct?
    // In "Ballz", you pull back like a slingshot or just point?
    // The image 1 has a dashed line pointing UP.
    // Let's implement "Drag to point". 
    // Calculating vector from launcher to finger.
    
    const dx = cx - launcherPos.current.x;
    const dy = cy - launcherPos.current.y;
    
    // Limit angle so you can't shoot into the floor
    if (dy > -10) return; // Must aim somewhat up

    aimVector.current = { x: dx, y: dy };
  };

  const handleEndInteraction = () => {
    if (!isAiming) return;
    setIsAiming(false);
    startShooting();
  };

  // Touch/Mouse Event Handlers
  const onTouchStart = (e: React.TouchEvent) => handleStartInteraction(e.touches[0].clientX, e.touches[0].clientY);
  const onTouchMove = (e: React.TouchEvent) => handleMoveInteraction(e.touches[0].clientX, e.touches[0].clientY);
  const onMouseDown = (e: React.MouseEvent) => handleStartInteraction(e.clientX, e.clientY);
  const onMouseMove = (e: React.MouseEvent) => handleMoveInteraction(e.clientX, e.clientY);

  return (
    <div className="relative w-full h-full bg-slate-900 overflow-hidden">
      {/* HUD */}
      <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start text-white z-10 pointer-events-none">
        <div>
          <h2 className="text-3xl font-bold">{score}</h2>
          <p className="text-sm text-green-400">Score</p>
        </div>
        <div className="text-right">
           <h2 className="text-3xl font-bold">Level {level}</h2>
           <p className="text-sm text-blue-400">Next: {ballCount + 1} Balls</p>
        </div>
      </div>

       {/* Exit Button */}
       <button 
          onClick={onExit}
          className="absolute top-4 left-1/2 -translate-x-1/2 p-2 bg-slate-800 rounded-full text-white z-20 hover:bg-slate-700 pointer-events-auto"
       >
          <ArrowLeft size={20} />
       </button>

      {/* Game Over Screen */}
      {gameOver && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm text-white">
          <h2 className="text-5xl font-bold text-red-500 mb-4">GAME OVER</h2>
          <p className="text-2xl mb-8">Score: {score}</p>
          <button 
            onClick={onExit}
            className="flex items-center gap-2 bg-white text-black px-6 py-3 rounded-full font-bold hover:bg-gray-200 pointer-events-auto"
          >
            <RefreshCw size={20} />
            Try Again
          </button>
        </div>
      )}

      <canvas
        ref={canvasRef}
        className="w-full h-full touch-none cursor-crosshair"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={handleEndInteraction}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={handleEndInteraction}
      />
    </div>
  );
};

export default GameCanvas;