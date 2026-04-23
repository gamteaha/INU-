'use client';

import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import confetti from 'canvas-confetti';
import Leaderboard from './components/Leaderboard';


// --- Sound Utilities ---
const playPopSound = () => {
  const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContext) return;
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(600, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.1);
  
  gain.gain.setValueAtTime(0.1, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
  
  osc.connect(gain);
  gain.connect(ctx.destination);
  
  osc.start();
  osc.stop(ctx.currentTime + 0.1);
};

// --- Constants & Types ---
const ROWS = 5;
const COLS = 8;
const BRICK_COLORS = [
  '#ff9999', // Light Red
  '#ffcc99', // Light Orange
  '#ffff99', // Light Yellow
  '#99ccff', // Light Blue
  '#99ff99', // Light Green
  '#cc99ff', // Light Purple
];

type GameState = 'START' | 'COUNTDOWN' | 'PLAYING' | 'PAUSED' | 'SUCCESS' | 'GAMEOVER';

interface Brick {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  isAlive: boolean;
  isLightRed: boolean;
}

export default function BrickBreaker() {
  // --- State ---
  const [gameState, setGameState] = useState<GameState>('START');
  const [userName, setUserName] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [redBricksCleared, setRedBricksCleared] = useState(0);
  const [timer, setTimer] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const [topRankings, setTopRankings] = useState<{ name: string; time: string; date?: string }[]>([]);
  const [finalTime, setFinalTime] = useState('');

  // --- Refs ---
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const hitSoundRef = useRef<HTMLAudioElement>(null);
  
  // Game Objects
  const ball = useRef({ x: 0, y: 0, dx: 4, dy: -4, radius: 8 });
  const paddle = useRef({ x: 0, y: 0, width: 100, height: 15, speed: 8 });
  const bricks = useRef<Brick[]>([]);
  const keys = useRef<{ [key: string]: boolean }>({});

  // --- Initialization ---
  useEffect(() => {
    // Handle Keyboard
    const handleKeyDown = (e: KeyboardEvent) => { keys.current[e.key] = true; };
    const handleKeyUp = (e: KeyboardEvent) => { keys.current[e.key] = false; };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // --- Game Functions ---
  const initGame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Reset Ball
    ball.current = {
      x: canvas.width / 2,
      y: canvas.height - 40,
      dx: 4 * (Math.random() > 0.5 ? 1 : -1),
      dy: -4,
      radius: 8
    };

    // Reset Paddle
    paddle.current = {
      x: (canvas.width - 100) / 2,
      y: canvas.height - 25,
      width: 100,
      height: 15,
      speed: 8
    };

    // Reset Bricks
    const brickWidth = (canvas.width - 60) / COLS;
    const brickHeight = 25;
    const padding = 5;
    const offsetTop = 50;
    const offsetLeft = 30;

    const totalBricks = ROWS * COLS;
    const targetRedCount = Math.floor(totalBricks * 0.3);
    
    // Create an array of brick configurations and shuffle
    const brickConfigs: { isLightRed: boolean; color: string }[] = [];
    for (let i = 0; i < totalBricks; i++) {
      if (i < targetRedCount) {
        brickConfigs.push({ isLightRed: true, color: '#ff9999' });
      } else {
        // Pick one of the other colors (starting from index 1 in BRICK_COLORS)
        const randomColor = BRICK_COLORS[1 + Math.floor(Math.random() * (BRICK_COLORS.length - 1))];
        brickConfigs.push({ isLightRed: false, color: randomColor });
      }
    }
    
    // Shuffle
    for (let i = brickConfigs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [brickConfigs[i], brickConfigs[j]] = [brickConfigs[j], brickConfigs[i]];
    }

    const newBricks: Brick[] = [];
    let configIdx = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const config = brickConfigs[configIdx++];
        newBricks.push({
          x: c * (brickWidth + padding) + offsetLeft,
          y: r * (brickHeight + padding) + offsetTop,
          width: brickWidth,
          height: brickHeight,
          color: config.color,
          isAlive: true,
          isLightRed: config.isLightRed
        });
      }
    }
    bricks.current = newBricks;
    setRedBricksCleared(0);
    setScore(0);
    setLives(3);
    setTimer(0);
  };

  const startGame = () => {
    if (!userName.trim()) return alert('이름을 입력해주세요!');
    setGameState('COUNTDOWN');
    setCountdown(3);
  };

  useEffect(() => {
    if (gameState === 'COUNTDOWN') {
      if (countdown > 0) {
        const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
        return () => clearTimeout(timer);
      } else {
        setGameState('PLAYING');
        initGame();
      }
    }
  }, [gameState, countdown]);

  // Timer Effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (gameState === 'PLAYING') {
      interval = setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameState]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // --- Main Game Loop ---
  const update = () => {
    if (gameState !== 'PLAYING') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Move Paddle
    if (keys.current['ArrowLeft'] && paddle.current.x > 0) {
      paddle.current.x -= paddle.current.speed;
    }
    if (keys.current['ArrowRight'] && paddle.current.x < canvas.width - paddle.current.width) {
      paddle.current.x += paddle.current.speed;
    }

    // Move Ball
    ball.current.x += ball.current.dx;
    ball.current.y += ball.current.dy;

    // Wall Collision (with snapping to prevent sticking)
    if (ball.current.x + ball.current.radius > canvas.width) {
      ball.current.x = canvas.width - ball.current.radius;
      ball.current.dx = -Math.abs(ball.current.dx);
    } else if (ball.current.x - ball.current.radius < 0) {
      ball.current.x = ball.current.radius;
      ball.current.dx = Math.abs(ball.current.dx);
    }
    
    if (ball.current.y - ball.current.radius < 0) {
      ball.current.y = ball.current.radius;
      ball.current.dy = Math.abs(ball.current.dy);
    }

    // Paddle Collision
    if (
      ball.current.y + ball.current.radius > paddle.current.y &&
      ball.current.y < paddle.current.y + paddle.current.height &&
      ball.current.x > paddle.current.x &&
      ball.current.x < paddle.current.x + paddle.current.width
    ) {
      ball.current.y = paddle.current.y - ball.current.radius;
      ball.current.dy = -Math.abs(ball.current.dy);
      // Add angle variation
      const hitPos = (ball.current.x - (paddle.current.x + paddle.current.width / 2)) / (paddle.current.width / 2);
      ball.current.dx = hitPos * 5;
    }

    // Brick Collision
    bricks.current.forEach(brick => {
      if (brick.isAlive) {
        if (
          ball.current.x > brick.x &&
          ball.current.x < brick.x + brick.width &&
          ball.current.y > brick.y &&
          ball.current.y < brick.y + brick.height
        ) {
          ball.current.dy *= -1;
          brick.isAlive = false;
          setScore(s => s + 10);
          
          /* Hit sound using Web Audio API */
          playPopSound();

          if (brick.isLightRed) {
            setRedBricksCleared(prev => prev + 1);
          }
        }
      }
    });

    // Floor Collision (Life Loss)
    if (ball.current.y + ball.current.radius > canvas.height) {
      setLives(l => {
        const newLives = l - 1;
        if (newLives > 0) {
          // Reset ball position
          ball.current.x = canvas.width / 2;
          ball.current.y = canvas.height - 40;
          ball.current.dy = -4;
          ball.current.dx = 4 * (Math.random() > 0.5 ? 1 : -1);
        }
        return newLives;
      });
    }

    // Draw
    draw(ctx, canvas);
    requestRef.current = requestAnimationFrame(update);
  };

  const draw = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Paddle
    const paddleGradient = ctx.createLinearGradient(
      paddle.current.x, paddle.current.y, 
      paddle.current.x, paddle.current.y + paddle.current.height
    );
    paddleGradient.addColorStop(0, '#B2F7EF');
    paddleGradient.addColorStop(1, '#87CEEB');

    ctx.fillStyle = paddleGradient;
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'rgba(178, 247, 239, 0.6)';
    ctx.beginPath();
    ctx.roundRect(paddle.current.x, paddle.current.y, paddle.current.width, paddle.current.height, 8);
    ctx.fill();

    // Draw Ball
    const ballGradient = ctx.createRadialGradient(
      ball.current.x - ball.current.radius/3, 
      ball.current.y - ball.current.radius/3, 
      1, 
      ball.current.x, 
      ball.current.y, 
      ball.current.radius
    );
    ballGradient.addColorStop(0, '#ffffff');
    ballGradient.addColorStop(1, '#FFB6C1');

    ctx.fillStyle = ballGradient;
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#FFB6C1';
    ctx.beginPath();
    ctx.arc(ball.current.x, ball.current.y, ball.current.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Draw Bricks
    bricks.current.forEach(brick => {
      if (brick.isAlive) {
        ctx.fillStyle = brick.color;
        ctx.shadowBlur = 5;
        ctx.shadowColor = 'rgba(0,0,0,0.1)';
        ctx.beginPath();
        ctx.roundRect(brick.x, brick.y, brick.width, brick.height, 8);
        ctx.fill();

        // Cute top highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        const rTop = 8;
        ctx.moveTo(brick.x + rTop, brick.y);
        ctx.lineTo(brick.x + brick.width - rTop, brick.y);
        ctx.quadraticCurveTo(brick.x + brick.width, brick.y, brick.x + brick.width, brick.y + rTop);
        ctx.lineTo(brick.x + brick.width, brick.y + brick.height/2);
        ctx.lineTo(brick.x, brick.y + brick.height/2);
        ctx.lineTo(brick.x, brick.y + rTop);
        ctx.quadraticCurveTo(brick.x, brick.y, brick.x + rTop, brick.y);
        ctx.fill();
      }
    });
    ctx.shadowBlur = 0;
  };


  useEffect(() => {
    if (gameState === 'PLAYING') {
      requestRef.current = requestAnimationFrame(update);
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [gameState]);

  const handleSuccess = async () => {
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 }
    });
    const timeStr = formatTime(timer);
    setFinalTime(timeStr);
    
    // Save to Google Sheets API
    try {
      await fetch('/api/sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: userName,
          time: timeStr
        })
      });
    } catch (error) {
      console.error('Failed to save record:', error);
    }
  };

  useEffect(() => {
    if (gameState === 'PLAYING' && redBricksCleared >= 3) {
      setGameState('SUCCESS');
      handleSuccess();
    }
  }, [redBricksCleared, gameState]);

  useEffect(() => {
    if (gameState === 'PLAYING' && lives <= 0) {
      setGameState('GAMEOVER');
    }
  }, [lives, gameState]);

  useEffect(() => {
    if (audioRef.current) {
      if (gameState === 'PLAYING') {
        audioRef.current.volume = 0.2;
        audioRef.current.play().catch(e => console.log("Music play failed:", e));
      } else if (gameState === 'START' || gameState === 'SUCCESS' || gameState === 'GAMEOVER') {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    }
  }, [gameState]);

  // --- Mobile Controls ---
  const handleTouchMove = (e: React.TouchEvent) => {
    if (gameState !== 'PLAYING' || !canvasRef.current) return;
    const touch = e.touches[0];
    const rect = canvasRef.current.getBoundingClientRect();
    const touchX = touch.clientX - rect.left;
    
    // Account for canvas scaling (responsive)
    const scaleX = canvasRef.current.width / rect.width;
    const mappedX = touchX * scaleX;
    
    let newX = mappedX - paddle.current.width / 2;
    if (newX < 0) newX = 0;
    if (newX > canvasRef.current.width - paddle.current.width) newX = canvasRef.current.width - paddle.current.width;
    paddle.current.x = newX;
  };

  const getBgClass = () => {
    switch (gameState) {
      case 'START': return 'bg-start';
      case 'COUNTDOWN':
      case 'PLAYING':
      case 'PAUSED': return 'bg-game';
      case 'SUCCESS': return 'bg-success';
      case 'GAMEOVER': return 'bg-fail';
      default: return 'bg-start';
    }
  };

  return (
    <main className="container">
      <div className={`bg-gradient ${getBgClass()}`} />

      <Head>
        <title>INU 벽돌깨기 💖</title>
      </Head>

      {gameState === 'START' && (
        <div className="glass-panel content slide-up">
          <h1 className="title-text">INU 벽돌깨기</h1>
          <div className="mascot-box">
            <Image 
              src="/mascot.jpg" 
              alt="Mascot" 
              width={130} 
              height={130} 
              className="mascot-image"
            />
          </div>
          <div className="w-full flex flex-col items-center mt-4">
            <input 
              type="text" 
              placeholder="💖 사용자 이름을 입력하세요 💖" 
              className="input-field text-center font-bold"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
            />
            <button className="btn-primary w-full mt-2" onClick={startGame}>
              <span>게임 시작 🚀</span>
            </button>
          </div>
          <div className="creator-info">
            <p className="font-bold">✨ 인천대학교 데이터과학과 ✨</p>
            <p>202601664 김태희</p>
          </div>
        </div>
      )}

      {(gameState === 'PLAYING' || gameState === 'PAUSED' || gameState === 'COUNTDOWN') && (
        <div className="game-container content-wide slide-up">
          <div className="game-info-bar">
            <div>🏅 {score}</div>
            <div>⏱️ {formatTime(timer)}</div>
            <div>{'❤️'.repeat(lives)}</div>
            <div>🔥 Red: {redBricksCleared}/3</div>
          </div>
          
          <div className="relative group">
            <canvas 
              ref={canvasRef} 
              width={800} 
              height={500} 
              onTouchMove={handleTouchMove}
            />
            {gameState === 'COUNTDOWN' && (
              <div className="countdown">{countdown === 0 ? 'GO!' : countdown}</div>
            )}
            {gameState === 'PAUSED' && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/40 rounded-2xl backdrop-blur-md">
                <h2 className="text-6xl font-black text-white drop-shadow-md">PAUSED 💤</h2>
              </div>
            )}
          </div>

          <div className="flex gap-4 mt-6">
            <button 
              className={`btn-primary ${gameState === 'PAUSED' ? 'btn-green' : ''}`} 
              onClick={() => setGameState(gameState === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
            >
              {gameState === 'PAUSED' ? '🔄 다시 시작' : '🎮 일시 정지'}
            </button>
            <button className="btn-primary btn-red" onClick={() => setGameState('START')}>
              ❌ 게임 종료
            </button>
          </div>
        </div>
      )}

      {gameState === 'SUCCESS' && (
        <div className="glass-panel content-rank slide-up">
          <h2 className="title-text text-white drop-shadow-md">🎉 축하합니다! 🎉</h2>
          <p className="text-2xl mb-6 text-[var(--cute-skyblue)] font-bold bg-white px-6 py-2 rounded-full shadow-sm">
            완료 시간: <span>{finalTime}</span>
          </p>
          
          <div className="w-full bg-white/50 rounded-[30px] p-6 mb-8 shadow-sm text-white">
            <Leaderboard />
          </div>

          <button className="btn-primary w-full" onClick={() => setGameState('START')}>
            🏠 메인으로 이동
          </button>
        </div>
      )}

      {gameState === 'GAMEOVER' && (
        <div className="glass-panel content slide-up">
          <h2 className="title-text text-white drop-shadow-md">😢 GAME OVER</h2>
          <p className="text-2xl text-[var(--text-dark)] mb-8 font-bold">다시 도전해 보세요!</p>
          <button className="btn-primary btn-red w-full" onClick={() => setGameState('START')}>
            🔄 다시 시작하기
          </button>
        </div>
      )}

      <audio ref={audioRef} loop src="/Hyper_Speed_Run.mp3" />
      {/* <audio ref={hitSoundRef} src="/hit.mp3" /> */}
    </main>
  );
}
