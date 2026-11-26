# Lanczos Image Upscaler & Visual Quality Utility

An image upscaling application built around **Lanczos resampling** to enlarge low-resolution visuals while preserving sharp edges, fine textures, and natural detail without introducing artificial blur or severe ringing artifacts.

## Key Features
- **High-Precision Lanczos Resampling:** Uses windowed sinc filtering for superior edge preservation compared to standard bilinear or bicubic interpolation.
- **Artifact & Quality Control:** Designed to inspect and mitigate compression noise, aliasing, and color banding during resolution scaling.
- **Multimodal & Publishing Workflow:** Built to prepare high-resolution assets for digital publishing, UI elements, and visual dataset evaluation.

## Relevance to Multimodal AI Evaluation
Evaluating generative image models requires spotting subtle visual flaws (blur, texture degradation, upscaling artifacts, and edge distortion). Developing this utility provided hands-on benchmarking experience comparing algorithmic interpolation against AI-generated visual outputs.

## Development & Tech Stack
- **Stack:** TypeScript, HTML5, CSS3, Vite
- **Workflow:** Built through iterative prompt engineering, specifying front-end architecture, resampling mechanics, and visual behavior while reviewing and validating outputs.
