import React, { useState, useCallback } from 'react';
import { colorizeImage } from './services/geminiService';
import { fileToGenerativePart } from './utils/fileUtils';

// --- Helper & Icon Components ---

const UploadIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l-3.75 3.75M12 9.75l3.75 3.75M3 17.25V21h18v-3.75M3 12.75h18" />
    </svg>
);

const SparklesIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.5 21.75l-.398-1.188a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.188-.398a2.25 2.25 0 001.423-1.423L16.5 15.75l.398 1.188a2.25 2.25 0 001.423 1.423l1.188.398-1.188.398a2.25 2.25 0 00-1.423 1.423z" />
    </svg>
);

const ResetIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0011.664 0l3.181-3.183m-4.991-2.696L7.985 5.644m0 0l-3.181 3.183m3.181-3.183l4.991 4.99" />
    </svg>
);


const Loader: React.FC = () => (
    <div className="flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-400"></div>
    </div>
);

interface ImageCardProps {
    title: string;
    imageUrl: string | null;
    isLoading?: boolean;
    children?: React.ReactNode;
}

const ImageCard: React.FC<ImageCardProps> = ({ title, imageUrl, isLoading = false, children }) => (
    <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-6 flex flex-col items-center justify-center aspect-square shadow-2xl shadow-purple-500/10 border border-white/10 w-full h-full">
        <h2 className="text-xl font-semibold mb-4 text-gray-300">{title}</h2>
        <div className="relative w-full h-full flex items-center justify-center rounded-2xl bg-black/30 overflow-hidden">
            {isLoading ? <Loader /> : (
                imageUrl ? <img src={imageUrl} alt={title} className="object-contain max-w-full max-h-full" /> : children
            )}
        </div>
    </div>
);

// --- Main App Component ---

export default function App() {
    const [originalFile, setOriginalFile] = useState<File | null>(null);
    const [originalImage, setOriginalImage] = useState<string | null>(null);
    const [colorizedImage, setColorizedImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            if (file.type.startsWith('image/')) {
                setOriginalFile(file);
                const reader = new FileReader();
                reader.onloadend = () => {
                    setOriginalImage(reader.result as string);
                };
                reader.readAsDataURL(file);
                setColorizedImage(null);
                setError(null);
            } else {
                setError('Please select a valid image file.');
                setOriginalFile(null);
                setOriginalImage(null);
            }
        }
    };

    const handleColorize = useCallback(async () => {
        if (!originalFile) {
            setError('Please select an image first.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setColorizedImage(null);

        try {
            const imagePart = await fileToGenerativePart(originalFile);
            const resultBase64 = await colorizeImage(imagePart);
            setColorizedImage(`data:image/png;base64,${resultBase64}`);
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'Failed to colorize image. Please try again.');
        } finally {
            setIsLoading(false);
        }
    }, [originalFile]);

    const handleReset = () => {
        setOriginalFile(null);
        setOriginalImage(null);
        setColorizedImage(null);
        setIsLoading(false);
        setError(null);
        const fileInput = document.getElementById('file-upload') as HTMLInputElement;
        if (fileInput) {
            fileInput.value = '';
        }
    };


    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-black text-gray-100 font-sans flex flex-col p-4 sm:p-6 lg:p-8">
            <header className="text-center mb-10">
                <h1 className="text-4xl sm:text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 drop-shadow-lg">
                    Image Colorizer AI
                </h1>
                <p className="text-gray-400 mt-3 max-w-2xl mx-auto text-lg">
                    Breathe new life into your black and white photos. Upload an image and let Gemini AI add vibrant, realistic color.
                </p>
            </header>

            <main className="flex-grow flex flex-col items-center">
                <div className="w-full max-w-7xl grid grid-cols-1 md:grid-cols-2 gap-8">
                    <ImageCard title="Original Image" imageUrl={originalImage}>
                        <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center justify-center w-full h-full text-gray-400 border-2 border-dashed border-gray-600 rounded-2xl hover:border-purple-400 hover:text-purple-400 transition-all duration-300">
                            <UploadIcon className="w-16 h-16 mb-2" />
                            <span className="font-semibold text-lg">Click to upload</span>
                            <span className="text-sm">or drag and drop</span>
                            <input id="file-upload" type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                        </label>
                    </ImageCard>
                    <ImageCard title="Colorized Result" imageUrl={colorizedImage} isLoading={isLoading}>
                        {!colorizedImage && !isLoading && (
                            <div className="text-center text-gray-500">
                                <SparklesIcon className="w-20 h-20 mx-auto mb-3 text-gray-600" />
                                <p className="text-lg">Your colorized image will appear here</p>
                            </div>
                        )}
                    </ImageCard>
                </div>

                {error && (
                    <div className="mt-8 text-center bg-red-500/10 border border-red-500/30 text-red-300 p-4 rounded-xl max-w-lg w-full">
                        <p className="font-semibold">An Error Occurred</p>
                        <p className="text-sm">{error}</p>
                    </div>
                )}
            </main>

            <footer className="w-full text-center p-4 mt-8 flex-shrink-0">
                {!colorizedImage ? (
                    <button
                        onClick={handleColorize}
                        disabled={!originalFile || isLoading}
                        className="disabled:bg-gray-600 disabled:cursor-not-allowed disabled:text-gray-400
                     bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 
                     text-white font-bold py-4 px-12 rounded-full shadow-lg shadow-purple-500/20 transform
                     hover:scale-105 transition-all duration-300 ease-in-out text-xl flex items-center gap-3 mx-auto"
                    >
                        <SparklesIcon className="w-7 h-7" />
                        {isLoading ? 'Colorizing...' : 'Colorize Image'}
                    </button>
                ) : (
                    <button
                        onClick={handleReset}
                        className="bg-gray-700/50 border border-gray-600 hover:border-purple-500 hover:text-purple-400 
                        text-white font-bold py-4 px-12 rounded-full shadow-lg transform
                        hover:scale-105 transition-all duration-300 ease-in-out text-xl flex items-center gap-3 mx-auto"
                    >
                        <ResetIcon className="w-7 h-7" />
                        Colorize Another Image
                    </button>
                )}
            </footer>
        </div>
    );
}