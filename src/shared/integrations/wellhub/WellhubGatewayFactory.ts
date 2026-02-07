import { IWellhubGateway } from '../interfaces/IWellhubGateway';
import WellhubClient from './WellhubClient';
import MockWellhubGateway from './MockWellhubGateway';
import { WellhubEnvironment } from './types';

let _gateway: IWellhubGateway | null = null;
let _useMock: boolean = false;

export const getWellhubGateway = (environment?: WellhubEnvironment): IWellhubGateway => {
    if (!_gateway) {
        _gateway = _useMock
            ? new MockWellhubGateway()
            : new WellhubClient(environment || 'SANDBOX');
    }
    return _gateway;
};

export const useMockGateway = (): void => {
    _useMock = true;
    _gateway = null;
};

export const useRealGateway = (): void => {
    _useMock = false;
    _gateway = null;
};

export const resetWellhubGatewayFactory = (): void => {
    _gateway = null;
    _useMock = false;
};
