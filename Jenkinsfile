// =============================================================================
// UniGest — Pipeline Multibranch (client + service)
//
//  develop / PR-*  -> build de imágenes (compila y empaqueta el backend con Maven)
//  test            -> build + despliegue blue/green en TEST  (https://test-unigest.<dominio>)
//  prod            -> build + despliegue blue/green en PROD  (https://unigest.<dominio>)
//
// Credenciales (Manage Jenkins -> Credentials, tipo "Secret file"):
//  - unigest-test-env   .env real del ambiente test (ver .env.example)
//  - unigest-prod-env   .env real del ambiente prod
// =============================================================================
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '15'))
        timeout(time: 40, unit: 'MINUTES')
    }

    environment {
        APP = 'unigest'
    }

    stages {
        stage('Detectar ambiente') {
            steps {
                script {
                    env.DEPLOY_ENV = (env.CHANGE_ID == null && env.BRANCH_NAME in ['test', 'prod']) ? env.BRANCH_NAME : ''
                    env.IMAGE_TAG  = "${env.BRANCH_NAME}-${env.GIT_COMMIT.take(8)}-b${env.BUILD_NUMBER}".toLowerCase().replaceAll('[^a-z0-9_.-]', '-')
                    env.FRONT_BASE = "${[prod: 3301, test: 3311][env.DEPLOY_ENV] ?: 0}"
                    echo "Rama=${env.BRANCH_NAME} | Destino PR=${env.CHANGE_TARGET ?: '-'} | Despliegue=${env.DEPLOY_ENV ?: 'ninguno'} | Tag=${env.IMAGE_TAG}"
                }
            }
        }

        stage('Construir imágenes') {
            steps {
                // El build no necesita secretos: se valida y construye con la plantilla .env.example
                sh '''
                    set -eu
                    export FRONT_PORT=1
                    docker compose -p "$APP-build" --env-file .env.example config --quiet
                    docker compose -p "$APP-build" --env-file .env.example build --pull
                '''
            }
        }

        stage('Desplegar (blue/green)') {
            when { expression { env.DEPLOY_ENV } }
            steps {
                withCredentials([file(credentialsId: "unigest-${env.DEPLOY_ENV}-env", variable: 'ENV_FILE')]) {
                    sh '''
                        set -eu
                        grep -qx "APP_ENV=$DEPLOY_ENV" "$ENV_FILE" || { echo "ERROR: la credencial no corresponde a APP_ENV=$DEPLOY_ENV"; exit 1; }
                        bash deploy/bluegreen.sh "$APP" "$DEPLOY_ENV" "$ENV_FILE" \
                          "${APP}_${DEPLOY_ENV}_front=FRONT_PORT:$FRONT_BASE"
                    '''
                }
            }
        }

        stage('Smoke test') {
            when { expression { env.DEPLOY_ENV } }
            steps {
                sh '''
                    set -eu
                    port=$(grep -o '127.0.0.1:[0-9]*' "/etc/nginx/upstreams/${APP}_${DEPLOY_ENV}_front.conf" | cut -d: -f2)
                    curl -fsS --max-time 5 "http://127.0.0.1:${port}/api/status" | grep -q UP
                    echo "OK UniGest ($DEPLOY_ENV) en 127.0.0.1:$port"
                '''
            }
        }
    }

    post {
        always {
            sh '''
                for repo in unigest-backend unigest-frontend; do
                  docker image ls "$repo" --format '{{.Repository}}:{{.Tag}}' | tail -n +6 | xargs -r docker rmi >/dev/null 2>&1 || true
                done
                docker image prune -f >/dev/null 2>&1 || true
            '''
        }
        success { echo "Pipeline OK (${env.DEPLOY_ENV ?: 'sin despliegue'})" }
        failure { echo "Pipeline FALLÓ en ${env.BRANCH_NAME}. El tráfico sigue en el color anterior." }
    }
}
