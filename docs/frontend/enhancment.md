# Plan:
- Make the project automatically find the frontend pages and buld dynamic routes for them.
- Use /src folder for the frontend code.
- Use a modern frontend framework (like React, Vue, or Svelte) for better user experience.
- Integrate Vite development server with the project to enable hot-reloading and faster builds.
- Ensure that the frontend can communicate with the backend via API calls.

# Frontend Enhancement
This document outlines the planned enhancements for the frontend of our project. The goal is to improve the user experience, streamline development, and ensure seamless integration with the backend.
## Objectives
1. **Dynamic Route Generation**: Implement a system that automatically detects frontend pages and generates dynamic routes for them. This will simplify the process of adding new pages and reduce manual configuration.
2. **Modern Frontend Framework**: Transition to a modern frontend framework such as React, Vue, or Svelte. This will provide a more robust and flexible architecture for building user interfaces, allowing for better state management and component-based development. As a building tool we will be using Vite.
3. **Vite Integration**: Integrate the Vite development server into the project. Vite offers fast hot-reloading and optimized builds, which will significantly enhance the development workflow and improve build times.
4. **API Communication**: Ensure that the frontend can effectively communicate with the backend through API calls. This will involve setting up appropriate endpoints and ensuring that data can be fetched and sent seamlessly between the frontend and backend.

## Architecture
- **Frontend Folder Structure**: A frontend page consists of tow parts:
    - A `src/pages/pageName` This is the source code that will be run inside the browser. Here is possible to use React, Vue, or Svelte.
    - A `backend/views/pages/pageName`. This the backend part that will render the frontend page inside an HTML template. This part is responsible for serving the frontend code to the client. Every page should have at least tow files:
        - `backend/views/pages/pageName/index.html`: A Nunjucks powered template for the page.
        - `backend/views/pages/pageName/service.js`: Additional functionalities and data that will be passed to the tempalte on rendring the page.
- **Dynamic Route Handling**: The project will include a script that scans the `backend/views/pages` directory for new pages and automatically generates the necessary routes in the backend to serve these pages.
- **Assets and Statics**: Static assets such as images, stylesheets, and scripts will be automatically added, managed, and served efficiently to support the frontend pages.
- **API Endpoints**: The backend will expose API endpoints that the frontend can call to fetch or send data. These endpoints will be designed to handle JSON requests and responses, ensuring smooth communication between the frontend and backend.
- **Vite Integration**: Vite will be integrated as the development server and build tool for the frontend. This will enable fast hot-reloading during development and optimized production builds, improving the overall developer experience and application performance. If the process of implementing Vit is too complex we can use alternative tools like Webpack or Parcel or just have anotehr development server using the project, like to have anothe entry point called `backend/dev_server.js` that will run the Project server for development purposes.
