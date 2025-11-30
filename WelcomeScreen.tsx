import React, { useState, useRef } from 'react';
import { Play, Upload } from 'lucide-react';

interface WelcomeScreenProps {
  onStart: (imageSrc: string) => void;
  existingImage: string | null;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStart, existingImage }) => {
  const [image, setImage] = useState<string | null>(existingImage);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleStart = () => {
    if (image) {
      onStart(image);
    }
  };

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-white p-6 z-50">
      <h1 className="text-4xl font-bold mb-2 text-green-400 tracking-wider text-center">大梦打砖块</h1>
      <p className="text-slate-400 mb-8 text-center max-w-xs">
        上传一张大梦的照片来开始游戏吧！
      </p>

      <div className="mb-8 relative group cursor-pointer" onClick={handleUploadClick}>
        <div 
          className={`w-32 h-32 rounded-full border-4 ${image ? 'border-green-500' : 'border-slate-600'} flex items-center justify-center overflow-hidden bg-slate-800 shadow-[0_0_15px_rgba(74,222,128,0.2)] hover:border-green-400 transition-colors`}
        >
          {image ? (
            <img src={image} alt="Game Ball" className="w-full h-full object-cover" />
          ) : (
            <div className="flex flex-col items-center text-slate-500">
              <Upload size={32} className="mb-1" />
              <span className="text-xs font-bold">上传图片</span>
            </div>
          )}
        </div>
        
        {/* Overlay hint */}
        <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 bg-slate-700 text-white text-xs px-2 py-1 rounded-full whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          点击更换
        </div>
      </div>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="image/*" 
        className="hidden" 
      />

      <button
        onClick={handleStart}
        disabled={!image}
        className={`flex items-center gap-2 px-12 py-4 rounded-full font-bold text-xl transition-all transform active:scale-95 ${
          image 
            ? 'bg-green-500 hover:bg-green-400 text-slate-900 shadow-[0_0_20px_rgba(74,222,128,0.5)] animate-pulse' 
            : 'bg-slate-700 text-slate-500 cursor-not-allowed'
        }`}
      >
        <Play fill="currentColor" />
        开始游戏
      </button>
      
      <p className="mt-8 text-xs text-slate-600">
        触摸屏幕并拖动来瞄准
      </p>
    </div>
  );
};

export default WelcomeScreen;