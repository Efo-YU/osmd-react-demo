import React, { useEffect, useRef } from "react";
import { OpenSheetMusicDisplay } from "opensheetmusicdisplay";

function App() {
  const osmdContainerRef = useRef<HTMLDivElement>(null);
  const osmdInstanceRef = useRef<OpenSheetMusicDisplay | null>(null);

  // Effect to initialize OSMD once on mount
  useEffect(() => {
    if (osmdContainerRef.current && !osmdInstanceRef.current) {
      const osmd = new OpenSheetMusicDisplay(osmdContainerRef.current, {
        autoResize: true,
        backend: "svg",
        drawTitle: true,
        drawCredits: true,
      });
      osmdInstanceRef.current = osmd;
    }

    return () => {
      if (osmdInstanceRef.current) {
        osmdInstanceRef.current.clear();
      }
    };
  }, []);

  /**
   * Handles the file selection event.
   * Reads the file as an ArrayBuffer, converts to a binary string,
   * and loads it into OSMD.
   */
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const osmd = osmdInstanceRef.current;

    if (!file || !osmd) {
      return;
    }

    const reader = new FileReader();

    // This onload handler will process the ArrayBuffer
    reader.onload = async (e) => {
      const buffer = e.target?.result as ArrayBuffer;
      if (!buffer) {
        alert("Failed to read file buffer.");
        return;
      }

      // --- THIS IS THE FIX ---
      // Convert ArrayBuffer to a "binary string"
      // OSMD's load function expects a string, and it detects
      // MXL (zip) by checking the first bytes of that string.
      // This method avoids corrupting binary data by trying to read it as UTF-8.
      const bytes = new Uint8Array(buffer);
      let binaryString = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binaryString += String.fromCharCode(bytes[i]);
      }
      // --- END OF FIX ---

      try {
        osmd.clear();

        // Pass the binary string to osmd.load. It will auto-detect
        // if it's a ZIP (MXL) or plain text (XML).
        await osmd.load(binaryString);

        osmd.render();
      } catch (error) {
        console.error("Error loading or rendering score:", error);
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        alert(`Error rendering file: ${errorMessage}`);
      }
    };

    reader.onerror = (e) => {
      console.error("FileReader error:", e);
      alert("Error reading file.");
    };

    // ALWAYS read the file as an ArrayBuffer.
    // This is the correct, safe way to read any file (binary or text)
    // without risking data corruption.
    reader.readAsArrayBuffer(file);
  };

  return (
    // Main container with Tailwind v4 classes
    <div className="flex min-h-screen flex-col items-center justify-start bg-gray-900 p-8 text-gray-100">
      <header className="mb-8 w-full max-w-5xl text-center">
        <h1 className="text-4xl font-bold">OSMD React File Upload</h1>
        <p className="mt-2 text-lg text-gray-400">
          Select a local MusicXML file to render it.
        </p>
      </header>

      <main className="flex w-full max-w-5xl flex-col items-center gap-8">
        {/* File Input */}
        <div>
          <label className="block">
            <span className="sr-only">Choose file</span>
            <input
              type="file"
              onChange={handleFileChange}
              accept=".xml,.musicxml,.mxl"
              className="block w-full text-sm text-gray-400
                         file:mr-4 file:rounded-full file:border-0
                         file:bg-violet-600 file:px-4 file:py-2
                         file:text-sm file:font-semibold file:text-white
                         hover:file:cursor-pointer hover:file:bg-violet-700"
            />
          </label>
        </div>

        {/* This is the container div for OSMD */}
        <div
          ref={osmdContainerRef}
          className="w-full rounded-lg bg-white p-4 shadow-lg"
        />
      </main>
    </div>
  );
}

export default App;
