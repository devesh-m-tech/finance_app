import { Module, Global, Logger } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Counter, CounterSchema } from './counters/counter.schema';
import { CounterService } from './counters/counter.service';
import { TransactionHelper } from './transactions/transaction.helper';

const logger = new Logger('DatabaseModule');

@Global()
@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('mongodb.uri'),
        connectionFactory: (connection) => {
          if (connection.readyState === 1) {
            logger.log(`🍃 MongoDB connected successfully! Host: ${connection.host} | Database: ${connection.name}`);
          }
          connection.on('connected', () => {
            logger.log(`🍃 MongoDB connected successfully! Host: ${connection.host} | Database: ${connection.name}`);
          });
          connection.on('disconnected', () => {
            logger.warn('⚠️ MongoDB connection disconnected');
          });
          connection.on('error', (err: any) => {
            logger.error(`❌ MongoDB connection error: ${err.message}`);
          });
          return connection;
        },
      }),
    }),
    MongooseModule.forFeature([
      { name: Counter.name, schema: CounterSchema },
    ]),
  ],
  providers: [CounterService, TransactionHelper],
  exports: [CounterService, TransactionHelper, MongooseModule],
})
export class DatabaseModule {}
