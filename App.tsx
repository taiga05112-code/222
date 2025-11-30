import React, { useState } from 'react';
import WelcomeScreen from './components/WelcomeScreen';
import GameCanvas from './components/GameCanvas';

function App() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameImage, setGameImage] = useState<string | null>(null);
  
  const startGame = (imageSrc: string) => {
    setGameImage(imageSrc);
    setIsPlaying(true);
  };

  const exitGame = () => {
    setIsPlaying(false);
    // We keep the image so the user doesn't have to upload again if they retry
  };

  return (
    <div className="w-full h-full relative">
      {isPlaying && gameImage ? (
        <GameCanvas ballImageSrc={gameImage} onExit={exitGame} />
      ) : (
        <WelcomeScreen onStart={startGame} existingImage={gameImage} />
      )}
    </div>
  );
}

export default App;