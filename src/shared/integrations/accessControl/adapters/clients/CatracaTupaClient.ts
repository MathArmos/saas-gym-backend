import axios, { AxiosInstance } from 'axios';
import {
  CatracaTupaConfig,
  CatracaTupaConnectionResult,
  CatracaTupaStatus,
  SyncUsuariosRequest,
  SyncUsuariosResult,
  LiberarAcessoRequest,
  ResponderSolicitacaoRequest,
  GetRecordsRequest,
  GetRecordsResponse,
  AjustarDataHoraRequest,
  DiscoverDevicesResponse,
  TupaApiResponse,
} from './types';

/**
 * HTTP client for Catraca Tupã C# Bridge microservice
 *
 * This client communicates with the .NET microservice that wraps
 * the Comunicador.dll (Proveu Tupã DLL).
 *
 * All methods are async and return promises.
 */
export class CatracaTupaClient {
  private client: AxiosInstance;

  constructor(baseURL: string, timeout: number = 10000) {
    this.client = axios.create({
      baseURL,
      timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Connects to a Tupã device
   */
  async connect(config: CatracaTupaConfig): Promise<CatracaTupaConnectionResult> {
    const response = await this.client.post<CatracaTupaConnectionResult>(
      '/api/catraca/connect',
      config
    );
    return response.data;
  }

  /**
   * Disconnects from a Tupã device
   */
  async disconnect(deviceId: string): Promise<TupaApiResponse> {
    const response = await this.client.post<TupaApiResponse>('/api/catraca/disconnect', {
      deviceId,
    });
    return response.data;
  }

  /**
   * Gets current status of a device
   */
  async getStatus(deviceId: string): Promise<CatracaTupaStatus> {
    const response = await this.client.get<CatracaTupaStatus>(
      `/api/catraca/status/${deviceId}`
    );
    return response.data;
  }

  /**
   * Grants access on the device (proactive release)
   */
  async liberarAcesso(request: LiberarAcessoRequest): Promise<TupaApiResponse> {
    const response = await this.client.post<TupaApiResponse>(
      '/api/catraca/liberar-acesso',
      request
    );
    return response.data;
  }

  /**
   * Responds to an access request event (reactive response)
   */
  async responderSolicitacao(request: ResponderSolicitacaoRequest): Promise<TupaApiResponse> {
    const response = await this.client.post<TupaApiResponse>(
      '/api/catraca/responder-solicitacao',
      request
    );
    return response.data;
  }

  /**
   * Syncs users list to the device
   */
  async syncUsuarios(request: SyncUsuariosRequest): Promise<SyncUsuariosResult> {
    const response = await this.client.post<SyncUsuariosResult>(
      '/api/catraca/sync-usuarios',
      request
    );
    return response.data;
  }

  /**
   * Retrieves access records from device logs
   */
  async getRegistros(request: GetRecordsRequest): Promise<GetRecordsResponse> {
    const response = await this.client.get<GetRecordsResponse>('/api/catraca/registros', {
      params: request,
    });
    return response.data;
  }

  /**
   * Adjusts device date/time
   */
  async ajustarDataHora(request: AjustarDataHoraRequest): Promise<TupaApiResponse> {
    const response = await this.client.post<TupaApiResponse>(
      '/api/catraca/ajustar-data-hora',
      request
    );
    return response.data;
  }

  /**
   * Gets current device date/time
   */
  async obterDataHora(deviceId: string): Promise<TupaApiResponse<{ datetime: string }>> {
    const response = await this.client.get<TupaApiResponse<{ datetime: string }>>(
      `/api/catraca/obter-data-hora/${deviceId}`
    );
    return response.data;
  }

  /**
   * Discovers devices on the network
   */
  async localizarEquipamentos(): Promise<DiscoverDevicesResponse> {
    const response = await this.client.post<DiscoverDevicesResponse>(
      '/api/catraca/localizar-equipamentos'
    );
    return response.data;
  }
}
