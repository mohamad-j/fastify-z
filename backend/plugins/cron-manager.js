import fp from 'fastify-plugin';
import cron from 'node-cron';
import { dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname( dirname(__filename) );

const jobsHandlersPath = __dirname + '/jobs-handlers/';

/**
 * A Fastify plugin that adds cron job management capabilities.
 *
 * @param {FastifyInstance} fastify - The Fastify instance.
 * @param {Object} options - Plugin options.
 * @param {Function} next - Callback to signal completion.
 */



export default fp(async function cronManager(fastify, options) {
  // Store scheduled tasks
  const tasks = new Map();

  async function addJob( jobName, jobHandlerName, pattern ) {
    try {
      const jobHandlerModule = await import( jobsHandlersPath + jobHandlerName + '.js' );
      const jobHandler = jobHandlerModule.default;

      if ( typeof jobHandler !== 'function' ) {
        fastify.log.error(`Job handler for ${jobName} is not a function.`);
        return;
      }

      // Schedule the job to run every minute as an example
      const task = cron.schedule(pattern, async () => {
        try {
          await jobHandler(fastify);
          console.log(`Job ${jobName} executed successfully.`);
        } catch (err) {
          fastify.log.error(`Error executing job ${jobName}: ${err.message}`);
        }
      });

      tasks.set(jobName, task);
      console.log(`Job ${jobName} scheduled successfully.`);
    } catch (err) {
      fastify.log.error(`Error adding job ${jobName}: ${err.message}`);
    }
  }


    fastify.decorate('cronManager', {
        addJob,
    });

    // Rutes for managing cron jobs
    fastify.post('/cron/add', async (request, reply) => {
        const { jobName, jobHandlerName, pattern } = request.body;

        if (!jobName || !jobHandlerName || !pattern) {
            return reply.status(400).send({ error: 'Missing required fields: jobName, jobHandlerName, pattern' });
        }

        await addJob(jobName, jobHandlerName, pattern);
        return reply.send({ status: 'Job added successfully' });
    });

    fastify.get('/cron/list', async (request, reply) => {
        const jobList = Array.from(tasks.keys());
        return reply.send({ jobs: jobList });
    });

    fastify.post('/cron/remove', async (request, reply) => {
        const { jobName } = request.body;
        
        if (!jobName || !tasks.has(jobName)) {
            return reply.status(400).send({ error: 'Invalid or missing jobName' });
        }
        const task = tasks.get(jobName);
        task.stop();
        tasks.delete(jobName);
        return reply.send({ status: `Job ${jobName} removed successfully` });
    });

    //// Gracefully stop all tasks on server shutdown
    fastify.addHook('onClose', async (instance, done) => {
        // Stop all scheduled tasks on server shutdown
        for (const [jobName, task] of tasks) {
            task.stop();
            fastify.log.info(`Job ${jobName} stopped.`);
        }
        done();
    });
});