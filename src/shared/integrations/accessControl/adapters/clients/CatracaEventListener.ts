import * as signalR from '@microsoft/signalr';
import { TupaAccessEvent } from './types';

/**
 * Event types emitted by the C# Bridge SignalR Hub
 */
export type CatracaEventType = 'OnSolicitarAcesso' | 'OnDesconecta' | 'OnExcecao';

/**
 * Event handler function type
 */
export type EventHandler<T = any> = (data: T) => void;

/**
 * SignalR event listener for Catraca Tupã C# Bridge
 *
 * Listens to real-time events from the microservice:
 * - OnSolicitarAcesso: When someone requests access (biometry scan)
 * - OnDesconecta: When device disconnects
 * - OnExcecao: When an error occurs
 *
 * The listener automatically reconnects on connection loss.
 */
export class CatracaEventListener {
  private connection: signalR.HubConnection;
  private handlers: Map<CatracaEventType, EventHandler[]> = new Map();
  private isConnected: boolean = false;

  constructor(hubUrl: string) {
    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl)
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: (retryContext) => {
          // Exponential backoff: 0s, 2s, 10s, 30s, then 60s
          if (retryContext.previousRetryCount === 0) return 0;
          if (retryContext.previousRetryCount === 1) return 2000;
          if (retryContext.previousRetryCount === 2) return 10000;
          if (retryContext.previousRetryCount === 3) return 30000;
          return 60000;
        },
      })
      .configureLogging(signalR.LogLevel.Information)
      .build();

    this.setupEventHandlers();
    this.setupConnectionLifecycle();
  }

  /**
   * Sets up SignalR event handlers for device events
   */
  private setupEventHandlers(): void {
    // Event: Access request (biometry scan)
    this.connection.on('OnSolicitarAcesso', (data: TupaAccessEvent) => {
      this.emit('OnSolicitarAcesso', data);
    });

    // Event: Device disconnected
    this.connection.on('OnDesconecta', (data: any) => {
      this.emit('OnDesconecta', data);
    });

    // Event: Exception/Error
    this.connection.on('OnExcecao', (data: any) => {
      this.emit('OnExcecao', data);
    });
  }

  /**
   * Sets up connection lifecycle handlers
   */
  private setupConnectionLifecycle(): void {
    this.connection.onclose((error) => {
      this.isConnected = false;
      console.error('[CatracaEventListener] Connection closed', error);
    });

    this.connection.onreconnecting((error) => {
      this.isConnected = false;
      console.warn('[CatracaEventListener] Reconnecting...', error);
    });

    this.connection.onreconnected((connectionId) => {
      this.isConnected = true;
      console.info('[CatracaEventListener] Reconnected', { connectionId });
    });
  }

  /**
   * Emits an event to all registered handlers
   */
  private emit<T = any>(event: CatracaEventType, data: T): void {
    const handlers = this.handlers.get(event);
    if (handlers) {
      handlers.forEach((handler) => {
        try {
          handler(data);
        } catch (error) {
          console.error(`[CatracaEventListener] Error in handler for ${event}`, error);
        }
      });
    }
  }

  /**
   * Registers an event handler
   *
   * @param event - Event type to listen to
   * @param handler - Handler function to call when event occurs
   */
  on<T = any>(event: CatracaEventType, handler: EventHandler<T>): void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event)!.push(handler);
  }

  /**
   * Removes an event handler
   *
   * @param event - Event type
   * @param handler - Handler function to remove
   */
  off<T = any>(event: CatracaEventType, handler: EventHandler<T>): void {
    const handlers = this.handlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index !== -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Starts listening to events (connects to SignalR hub)
   */
  async start(): Promise<void> {
    if (this.isConnected) {
      console.warn('[CatracaEventListener] Already connected');
      return;
    }

    try {
      await this.connection.start();
      this.isConnected = true;
      console.info('[CatracaEventListener] Connected to SignalR hub');
    } catch (error) {
      console.error('[CatracaEventListener] Failed to start connection', error);
      throw error;
    }
  }

  /**
   * Stops listening to events (disconnects from SignalR hub)
   */
  async stop(): Promise<void> {
    if (!this.isConnected) {
      console.warn('[CatracaEventListener] Not connected');
      return;
    }

    try {
      await this.connection.stop();
      this.isConnected = false;
      console.info('[CatracaEventListener] Disconnected from SignalR hub');
    } catch (error) {
      console.error('[CatracaEventListener] Failed to stop connection', error);
      throw error;
    }
  }

  /**
   * Gets current connection state
   */
  getConnectionState(): signalR.HubConnectionState {
    return this.connection.state;
  }

  /**
   * Checks if currently connected
   */
  getIsConnected(): boolean {
    return this.isConnected;
  }
}
